import { test, expect, type Page } from '@playwright/test';

interface FoldLayout {
  prefixCentre: number;
  linkLeft: number;
  middleY: number;
  hoverAreaRight: number;
  cabinetCentre: { x: number; y: number };
  themeToggleCentre: { x: number; y: number };
}

async function openCondensedPost(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/posts/current-fixture');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.body.style.minHeight = `${window.innerHeight * 4}px`;
    window.scrollTo(0, window.innerHeight * 2);
  });
  await expect(page.locator('#shrinking-link')).toHaveClass(/is-folded/);
}

async function readLayout(page: Page): Promise<FoldLayout> {
  return page.evaluate(() => {
    const centreOf = (element: Element | null) => {
      const box = element?.getBoundingClientRect() ?? new DOMRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    const link = document.getElementById('shrinking-link');
    const linkBox = link?.getBoundingClientRect() ?? new DOMRect();
    const hoverAreaWidth = link ? parseFloat(getComputedStyle(link, '::after').width) : NaN;
    return {
      prefixCentre: centreOf(link?.querySelector('.wordmark-prefix') ?? null).x,
      linkLeft: linkBox.left,
      middleY: linkBox.top + linkBox.height / 2,
      hoverAreaRight: linkBox.left + hoverAreaWidth,
      cabinetCentre: centreOf(document.querySelector('.archive-toggle .cabinet')),
      themeToggleCentre: centreOf(document.querySelector('.theme-toggle')),
    };
  });
}

async function unfoldsAt(page: Page, x: number, y: number): Promise<boolean> {
  await page.mouse.move(x, 600);
  await page.mouse.move(x, y, { steps: 6 });
  await page.waitForTimeout(500);
  return page
    .locator('#shrinking-link .wordmark-root')
    .evaluate((root) => parseFloat(getComputedStyle(root).maxWidth) > 0);
}

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'hover needs a mouse');
});

for (const width of [1024, 1280, 1440]) {
  test(`folded {un} stays folded on the way to the cabinet or theme toggle at ${width}px`, async ({ page }) => {
    await openCondensedPost(page, width);
    const layout = await readLayout(page);
    expect(await unfoldsAt(page, layout.linkLeft - 30, layout.middleY), 'bar left of {un}').toBe(false);
    expect(await unfoldsAt(page, layout.cabinetCentre.x, layout.cabinetCentre.y), 'cabinet').toBe(false);
    expect(await unfoldsAt(page, layout.hoverAreaRight + 30, layout.middleY), 'bar right of the unfolded word').toBe(false);
    expect(await unfoldsAt(page, layout.themeToggleCentre.x, layout.themeToggleCentre.y), 'theme toggle').toBe(false);
  });

  test(`folded {un} unfolds over itself and where the word unfolds to at ${width}px`, async ({ page }) => {
    await openCondensedPost(page, width);
    const layout = await readLayout(page);
    expect(await unfoldsAt(page, layout.prefixCentre, layout.middleY), '{un}').toBe(true);
    expect(await unfoldsAt(page, layout.hoverAreaRight - 20, layout.middleY), 'unfolded word area').toBe(true);
  });
}
