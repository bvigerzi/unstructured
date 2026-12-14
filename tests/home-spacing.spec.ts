import { test, expect } from '@playwright/test';

const screens = [
  { name: 'Pixel 10', width: 412, height: 923, maximumGap: 72 },
  { name: 'small phone', width: 375, height: 812, maximumGap: 72 },
  { name: 'iPad Pro 13 portrait', width: 1032, height: 1376, maximumGap: 80 },
  { name: 'laptop', width: 1440, height: 900, maximumGap: 112 },
  { name: 'large desktop', width: 1920, height: 1080, maximumGap: 120 },
];

test('home page keeps the first post close to the wordmark', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sets its own viewports');
  for (const screen of screens) {
    await page.setViewportSize({ width: screen.width, height: screen.height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => {
      const wordmarkBottom = document.getElementById('shrinking-link')?.getBoundingClientRect().bottom ?? NaN;
      const firstTitleTop = document.querySelector('.post-entry h2')?.getBoundingClientRect().top ?? NaN;
      return firstTitleTop - wordmarkBottom;
    });
    expect(gap, screen.name).toBeGreaterThanOrEqual(24);
    expect(gap, screen.name).toBeLessThanOrEqual(screen.maximumGap);
  }
});
