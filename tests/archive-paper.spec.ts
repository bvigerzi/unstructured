import { test, expect, type Page } from '@playwright/test';

const archivePages = ['/archives', '/archives/archived-fixture-newer'];
const presentPages = ['/', '/about', '/posts/current-fixture'];
const textureFiles = ['paper-grain.webp', 'paper-creases-light.webp', 'paper-creases-dark.webp'];
const paperColours = {
  archive: { light: 'rgb(228, 228, 224)', dark: 'rgb(27, 27, 26)' },
  present: { light: 'rgb(255, 255, 255)', dark: 'rgb(0, 0, 0)' },
};

async function useTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((savedTheme) => localStorage.setItem('theme', savedTheme), theme);
}

async function bodyBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

function contrastRatio(foreground: string, background: string): number {
  const luminance = (colour: string) => {
    const channels = (colour.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map((channel) => Number(channel) / 255);
    const linear = channels.map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((first, second) => second - first);
  return (lighter + 0.05) / (darker + 0.05);
}

test('archive view is set in server HTML', async ({ request }) => {
  expect(await (await request.get('/archives')).text()).toContain('data-view="archive"');
  expect(await (await request.get('/')).text()).not.toContain('data-view="archive"');
});

test('archive pages use grey paper in both themes', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await useTheme(page, theme);
    for (const path of archivePages) {
      await page.goto(path);
      expect(await bodyBackground(page), `${theme} ${path}`).toBe(paperColours.archive[theme]);
      const layers = await page.evaluate(() =>
        ['.paper-grain', '.paper-creases'].map((selector) => {
          const layer = document.querySelector(selector);
          return layer ? { blend: getComputedStyle(layer).mixBlendMode, image: getComputedStyle(layer).backgroundImage } : null;
        }),
      );
      expect(layers[0]?.blend, `${theme} grain`).toBe('overlay');
      expect(layers[1]?.blend, `${theme} creases`).toBe(theme === 'light' ? 'multiply' : 'soft-light');
      for (const layer of layers) expect(layer?.image, `${theme} ${path}`).toContain('/textures/');
    }
  }
});

test('theme toggle switches archive paper', async ({ page }) => {
  await useTheme(page, 'light');
  await page.goto('/archives');
  await page.locator('.theme-toggle').click();
  await expect.poll(() => bodyBackground(page)).toBe(paperColours.archive.dark);
});

test('main site keeps its paper and loads no textures', async ({ page }) => {
  const textureRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/textures/')) textureRequests.push(request.url());
  });
  for (const theme of ['light', 'dark'] as const) {
    await useTheme(page, theme);
    for (const path of presentPages) {
      await page.goto(path);
      expect(await bodyBackground(page), `${theme} ${path}`).toBe(paperColours.present[theme]);
      await expect(page.locator('.paper-layer'), `${theme} ${path}`).toHaveCount(0);
    }
  }
  expect(textureRequests).toEqual([]);
});

test('paper never blocks interaction', async ({ page }) => {
  await page.goto('/archives');
  const hits = await page.evaluate(() => {
    const centreOf = (element: Element) => {
      const box = element.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    const postLink = document.querySelector('.post-entry > a');
    const cabinet = document.querySelector('.archive-toggle');
    if (!postLink || !cabinet) return null;
    postLink.scrollIntoView({ block: 'center' });
    const postPoint = centreOf(postLink);
    const cabinetPoint = centreOf(cabinet.querySelector('.cabinet') ?? cabinet);
    return {
      pointerEvents: [...document.querySelectorAll('.paper-layer')].map((layer) => getComputedStyle(layer).pointerEvents),
      postLinkHit: postLink.contains(document.elementFromPoint(postPoint.x, postPoint.y)),
      cabinetHit: cabinet.contains(document.elementFromPoint(cabinetPoint.x, cabinetPoint.y)),
    };
  });
  expect(hits).not.toBeNull();
  expect(hits?.pointerEvents).toEqual(['none', 'none']);
  expect(hits?.postLinkHit).toBe(true);
  expect(hits?.cabinetHit).toBe(true);
});

test('texture files are small static images', async ({ request }) => {
  for (const fileName of textureFiles) {
    const response = await request.get(`/textures/${fileName}`);
    expect(response.status(), fileName).toBe(200);
    expect(response.headers()['content-type'], fileName).toBe('image/webp');
    expect((await response.body()).length, fileName).toBeLessThan(100 * 1024);
  }
});

test('archive text keeps AA contrast', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await useTheme(page, theme);
    await page.goto('/archives');
    const colours = await page.evaluate(() => {
      const mutedText = document.querySelector('.post-entry p');
      return {
        paper: getComputedStyle(document.body).backgroundColor,
        body: getComputedStyle(document.body).color,
        muted: mutedText ? getComputedStyle(mutedText).color : 'rgb(255, 255, 255)',
      };
    });
    expect(contrastRatio(colours.body, colours.paper), `${theme} body`).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colours.muted, colours.paper), `${theme} muted`).toBeGreaterThanOrEqual(4.5);
  }
});
