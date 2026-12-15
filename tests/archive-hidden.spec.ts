import { test, expect } from '@playwright/test';

test('cabinet is hidden when there are no archived posts', async ({ page }) => {
  for (const path of ['/', '/about', '/posts/only-current-fixture', '/archives']) {
    await page.goto(path);
    await expect(page.locator('.archive-toggle'), path).toHaveCount(0);
  }
});

test('wordmark keeps its original position when the cabinet is hidden', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const wordmarkBox = await page.locator('#shrinking-link').boundingBox();
  expect(wordmarkBox?.x).toBe(24);
});

test('empty archive still builds', async ({ page }) => {
  const response = await page.goto('/archives');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('from the archives');
  await expect(page.locator('.post-entry')).toHaveCount(0);
});
