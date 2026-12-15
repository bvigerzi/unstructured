import { test, expect, type Page } from '@playwright/test';

const screenWidths = [375, 412, 1032, 1440, 1920];
const pagesWithPostLayout = ['/posts/current-fixture', '/archives/archived-fixture-newer', '/about'];

async function wordmarkFontSize(page: Page) {
  return page.evaluate(() => {
    const wordmark = document.getElementById('shrinking-link');
    return wordmark ? parseFloat(getComputedStyle(wordmark).fontSize) : NaN;
  });
}

async function scrollUntilCondensed(page: Page) {
  await page.evaluate(() => {
    document.body.style.minHeight = `${window.innerHeight * 3}px`;
    window.scrollTo(0, window.innerHeight);
  });
  await expect
    .poll(() => page.evaluate(() => document.getElementById('shrinking-header')?.style.getPropertyValue('--condensed')))
    .toBe('1');
}

test('the wordmark is the same size on the home page and on post pages', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sets its own viewports');
  for (const width of screenWidths) {
    await page.setViewportSize({ width, height: 900 });

    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const homeSizeAtTop = await wordmarkFontSize(page);
    await scrollUntilCondensed(page);
    const homeSizeCondensed = await wordmarkFontSize(page);

    for (const path of pagesWithPostLayout) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(await wordmarkFontSize(page), `${path} at ${width}px, top`).toBeCloseTo(homeSizeAtTop, 1);
      await scrollUntilCondensed(page);
      expect(await wordmarkFontSize(page), `${path} at ${width}px, scrolled`).toBeCloseTo(homeSizeCondensed, 1);
    }
  }
});

test('the shrunk wordmark is never smaller than the cabinet', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sets its own viewports');
  for (const width of [375, 412, 768, 1024, 1279, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', ...pagesWithPostLayout]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await scrollUntilCondensed(page);
      const cabinetHeight = (await page.locator('.archive-toggle .cabinet').boundingBox())?.height ?? NaN;
      expect(await wordmarkFontSize(page), `${path} at ${width}px`).toBeGreaterThanOrEqual(cabinetHeight - 0.5);
    }
  }
});
