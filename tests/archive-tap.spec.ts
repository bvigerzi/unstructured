import { test, expect, type Page } from '@playwright/test';

const openScale = 1.28;
const closedScale = 1;
const journeys = [
  { from: '/', to: '/archives', startingScale: closedScale, restingScale: openScale },
  { from: '/archives', to: '/', startingScale: openScale, restingScale: closedScale },
];

interface DrawerFrame {
  path: string;
  scale: number;
}

async function recordDrawerFrames(page: Page) {
  await page.addInitScript(() => {
    const recordFrame = () => {
      const drawer = document.querySelector('.archive-toggle .drawer-top');
      if (drawer) {
        const { transform } = getComputedStyle(drawer);
        const frames = JSON.parse(localStorage.getItem('drawer-frames') ?? '[]');
        frames.push({ path: location.pathname, scale: transform === 'none' ? 1 : new DOMMatrix(transform).a });
        localStorage.setItem('drawer-frames', JSON.stringify(frames));
      }
      requestAnimationFrame(recordFrame);
    };
    requestAnimationFrame(recordFrame);
  });
}

async function drawerScales(page: Page, path: string): Promise<number[]> {
  const frames: DrawerFrame[] = await page.evaluate(() => JSON.parse(localStorage.getItem('drawer-frames') ?? '[]'));
  return frames.filter((frame) => frame.path === path).map((frame) => frame.scale);
}

async function clearDrawerFrames(page: Page) {
  await page.evaluate(() => localStorage.removeItem('drawer-frames'));
}

function expectFullSwing(scales: number[], startingScale: number, restingScale: number) {
  const distancesFromRest = scales.map((scale) => Math.abs(scale - restingScale));
  expect(Math.abs(scales[0] - startingScale)).toBeLessThan(0.1);
  expect(distancesFromRest).toEqual([...distancesFromRest].sort((first, second) => second - first));
  expect(distancesFromRest.at(-1)).toBeCloseTo(0);
}

function expectAllScales(scales: number[], expectedScale: number) {
  expect(scales.length).toBeGreaterThan(0);
  for (const scale of scales) expect(scale).toBeCloseTo(expectedScale);
}

async function lengthenSwing(page: Page, duration: string) {
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    if (!/text\/(html|css)/.test(response.headers()['content-type'] ?? '')) return route.fulfill({ response });
    const body = (await response.text()).replace(/(--cabinet-duration:\s*)(380ms|0?\.38s)/g, `$1${duration}`);
    return route.fulfill({ response, body });
  });
}

async function delayPage(page: Page, path: string, delay: number) {
  await page.route(`**${path}`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, delay));
    await route.continue();
  });
}

test.describe('on touch screens', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'touch only');
  });

  for (const { from, to, startingScale, restingScale } of journeys) {
    test(`a swing that finishes on ${from} is not replayed on ${to}`, async ({ page }) => {
      await recordDrawerFrames(page);
      await page.goto(from);
      await delayPage(page, to, 1500);
      await page.locator('.archive-toggle').tap({ noWaitAfter: true });
      await page.waitForURL(`**${to}`);
      await page.waitForTimeout(500);
      const departureScales = await drawerScales(page, from);
      expect(departureScales[0]).toBeCloseTo(startingScale);
      expect(departureScales.at(-1)).toBeCloseTo(restingScale);
      expectAllScales(await drawerScales(page, to), restingScale);
    });

    test(`a swing cut short on ${from} continues on ${to}`, async ({ page }) => {
      await lengthenSwing(page, '3s');
      await recordDrawerFrames(page);
      await page.goto(from);
      await page.locator('.archive-toggle').tap({ noWaitAfter: true });
      await page.waitForURL(`**${to}`);
      await page.waitForTimeout(3200);
      const distancesFromRest = (await drawerScales(page, to)).map((scale) => Math.abs(scale - restingScale));
      expect(distancesFromRest[0]).toBeGreaterThan(0.01);
      expect(distancesFromRest[0]).toBeLessThan(openScale - closedScale);
      expect(distancesFromRest).toEqual([...distancesFromRest].sort((first, second) => second - first));
      expect(distancesFromRest.at(-1)).toBeCloseTo(0);
    });
  }

  test('a tap swings the drawer without showing the label', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => addEventListener('click', (event) => event.preventDefault()));
    await page.locator('.archive-toggle').tap();
    await expect(page.locator('.archive-toggle .folder-tab')).toHaveCSS('opacity', '1');
    await expect(page.locator('.archive-toggle .archive-label-clip')).toHaveCSS('max-width', '0px');
    await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '0');
  });

  test('a tapped page restored from the back/forward cache swings the drawer closed', async ({ page }) => {
    await lengthenSwing(page, '1s');
    await recordDrawerFrames(page);
    await page.goto('/');
    await page.evaluate(() => addEventListener('click', (event) => event.preventDefault()));
    await page.locator('.archive-toggle').tap();
    await page.waitForTimeout(1300);
    await page.evaluate(() => {
      localStorage.removeItem('drawer-frames');
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await page.waitForTimeout(1300);
    expectFullSwing(await drawerScales(page, '/'), openScale, closedScale);
  });

  test('with reduced motion a tap never animates the drawer', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await recordDrawerFrames(page);
    await page.goto('/');
    await page.locator('.archive-toggle').tap();
    await page.waitForURL('**/archives');
    await page.waitForTimeout(500);
    for (const scale of await drawerScales(page, '/')) expect([closedScale, openScale]).toContain(scale);
    expectAllScales(await drawerScales(page, '/archives'), openScale);
  });
});

for (const { to, restingScale } of journeys) {
  test(`opening ${to} in a new tab shows the drawer at rest`, async ({ page }) => {
    await recordDrawerFrames(page);
    await page.goto(to);
    await page.waitForTimeout(500);
    expectAllScales(await drawerScales(page, to), restingScale);
  });
}

test('a drawer already opened by hover does not open again in the archive', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'hover needs a mouse');
  await page.goto('/');
  await page.locator('.archive-toggle .cabinet').hover();
  await page.waitForTimeout(600);
  await page.locator('.archive-toggle .cabinet').click();
  await page.waitForURL('**/archives');
  await expect(page.locator('.archive-toggle')).toHaveAttribute('data-mode', 'archive');
  const runningSwings = await page.locator('.archive-toggle .drawer-top').evaluate((drawer) =>
    drawer.getAnimations().filter((animation) => animation instanceof CSSAnimation).length,
  );
  expect(runningSwings).toBe(0);
});

for (const { from, to, startingScale, restingScale } of journeys) {
  test(`opening ${to} directly after ${from} swings the drawer`, async ({ page }) => {
    await lengthenSwing(page, '2s');
    await recordDrawerFrames(page);
    await page.goto(from);
    await clearDrawerFrames(page);
    await page.goto(to);
    await page.waitForTimeout(2300);
    expectFullSwing(await drawerScales(page, to), startingScale, restingScale);
  });

  test(`going back to ${to} from ${from} swings the drawer`, async ({ page }) => {
    await lengthenSwing(page, '2s');
    await recordDrawerFrames(page);
    await page.goto(to);
    await page.goto(from);
    await clearDrawerFrames(page);
    await page.goBack();
    await page.waitForTimeout(2300);
    expectFullSwing(await drawerScales(page, to), startingScale, restingScale);
  });
}

test('the wordmark leads home with a closing swing', async ({ page }) => {
  await lengthenSwing(page, '2s');
  await recordDrawerFrames(page);
  await page.goto('/archives');
  await clearDrawerFrames(page);
  await page.locator('header a[href="/"]').first().click();
  await page.waitForURL((url) => url.pathname === '/');
  await page.waitForTimeout(2300);
  expectFullSwing(await drawerScales(page, '/'), openScale, closedScale);
});

for (const [firstPath, secondPath, restingScale] of [
  ['/', '/about', closedScale],
  ['/archives', '/archives/archived-fixture-newer', openScale],
] as const) {
  test(`moving from ${firstPath} to ${secondPath} keeps the drawer still`, async ({ page }) => {
    await recordDrawerFrames(page);
    await page.goto(firstPath);
    await page.goto(secondPath);
    await page.waitForTimeout(500);
    expectAllScales(await drawerScales(page, secondPath), restingScale);
  });
}

test('with reduced motion opening the other view never animates the drawer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await recordDrawerFrames(page);
  await page.goto('/');
  await page.goto('/archives');
  await page.waitForTimeout(500);
  expectAllScales(await drawerScales(page, '/archives'), openScale);
});
