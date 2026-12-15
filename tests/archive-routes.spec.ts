import { test, expect } from '@playwright/test';

test('home page lists current posts only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.post-entry h2')).toHaveText(['Current fixture post']);
});

test('archive lists archived posts newest first', async ({ page }) => {
  await page.goto('/archives');
  await expect(page).toHaveTitle('from the archives — unstructured');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('from the archives');
  await expect(page.locator('.post-entry h2')).toHaveText(['Archived fixture newer', 'Archived fixture older']);
  const linkTargets = await page.locator('.post-entry > a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(linkTargets).toEqual(['/archives/archived-fixture-newer', '/archives/archived-fixture-older']);
});

test('archived post renders under /archives', async ({ page }) => {
  const response = await page.goto('/archives/archived-fixture-newer');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Archived fixture newer');
});

test('posts never cross between /posts and /archives', async ({ request }) => {
  expect((await request.get('/posts/archived-fixture-newer')).status()).toBe(404);
  expect((await request.get('/archives/current-fixture')).status()).toBe(404);
});

test('drafts appear nowhere', async ({ request }) => {
  expect((await request.get('/posts/current-draft-fixture')).status()).toBe(404);
  expect((await request.get('/archives/archived-draft-fixture')).status()).toBe(404);
});
