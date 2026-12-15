import { test, expect, type Locator } from '@playwright/test';

const postPages = ['/posts/current-fixture', '/archives/archived-fixture-newer'];
const listPages = ['/', '/archives'];

const underlineOf = (link: Locator) =>
  link.evaluate((element) => {
    const { textDecorationLine, textDecorationColor, textDecorationThickness, color } = getComputedStyle(element);
    return { line: textDecorationLine, matchesText: textDecorationColor === color, thickness: parseFloat(textDecorationThickness) };
  });

for (const pagePath of postPages) {
  for (const theme of ['light', 'dark']) {
    test(`body links on ${pagePath} are underlined at rest and thicken on hover and focus (${theme})`, async ({ page }) => {
      await page.goto(pagePath);
      await page.evaluate((chosenTheme) => document.documentElement.setAttribute('data-theme', chosenTheme), theme);
      const bodyLink = page.getByRole('link', { name: 'simulated body link' });

      const atRest = await underlineOf(bodyLink);
      expect(atRest.line).toBe('underline');
      await expect.poll(async () => (await underlineOf(bodyLink)).matchesText, 'underline is the text colour').toBe(true);

      await bodyLink.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(bodyLink).toBeFocused();
      expect((await underlineOf(bodyLink)).thickness).toBeGreaterThan(atRest.thickness);
      await bodyLink.blur();

      await bodyLink.hover();
      expect((await underlineOf(bodyLink)).thickness).toBeGreaterThan(atRest.thickness);
    });
  }
}

test('wordmark, navigation and post titles in lists are not underlined at rest', async ({ page }) => {
  for (const pagePath of [...listPages, ...postPages]) {
    await page.goto(pagePath);
    const underlinedLinks = await page
      .locator('a:not(.prose a)')
      .evaluateAll((links) => links.filter((link) => getComputedStyle(link).textDecorationLine !== 'none').map((link) => link.textContent?.trim()));
    expect(underlinedLinks, pagePath).toEqual([]);
  }
});

test('link preview card titles are not underlined', async ({ page }) => {
  await page.goto(postPages[0]);
  await page.locator('.prose article').evaluate((article) => {
    article.insertAdjacentHTML(
      'beforeend',
      '<article class="link-preview"><div class="link-preview__content"><a class="link-preview__title" href="https://example.com/">Simulated card</a></div></article>',
    );
  });
  expect((await underlineOf(page.getByRole('link', { name: 'Simulated card' }))).line).toBe('none');
});
