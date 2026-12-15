import { test, expect, type Page } from '@playwright/test';

const cabinetPages = ['/', '/about', '/posts/current-fixture', '/archives', '/archives/archived-fixture-newer'];

async function drawerIsOpen(page: Page): Promise<boolean> {
  return page.locator('.archive-toggle .drawer-top').evaluate((drawer) => getComputedStyle(drawer).transform !== 'none');
}

async function labelClipWidth(page: Page): Promise<number> {
  const box = await page.locator('.archive-toggle .archive-label-clip').boundingBox();
  return box?.width ?? 0;
}

test('cabinet mirrors the theme toggle on every page', async ({ page }) => {
  for (const path of cabinetPages) {
    await page.goto(path);
    const cabinetBox = await page.locator('.archive-toggle .cabinet').boundingBox();
    const themeToggleBox = await page.locator('.theme-toggle').boundingBox();
    const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(cabinetBox, path).not.toBeNull();
    expect(themeToggleBox, path).not.toBeNull();
    if (!cabinetBox || !themeToggleBox) continue;
    expect(Math.abs(cabinetBox.y + cabinetBox.height / 2 - (themeToggleBox.y + themeToggleBox.height / 2)), path).toBeLessThanOrEqual(1);
    expect(Math.abs(cabinetBox.x - (viewportWidth - (themeToggleBox.x + themeToggleBox.width))), path).toBeLessThanOrEqual(1);
  }
});

test('cabinet is larger on desktop than on narrow screens', async ({ page }) => {
  for (const [width, expectedSize] of [[1440, 40], [1280, 40], [1279, 32], [1200, 32], [375, 32]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cabinetBox = await page.locator('.archive-toggle .cabinet').boundingBox();
    expect(cabinetBox?.width, `${width}px`).toBe(expectedSize);
    expect(cabinetBox?.height, `${width}px`).toBe(expectedSize);
  }
});

test('label grows with the cabinet on desktop', async ({ page }) => {
  for (const [width, expectedFontSize] of [[1440, '17.6px'], [1280, '17.6px'], [1279, '14px'], [375, '14px']]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('.archive-toggle .archive-label'), `${width}px`).toHaveCSS('font-size', expectedFontSize);
  }
});

test('hover labels are never cut off', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'hover needs a mouse');
  for (const width of [1440, 1280, 1279]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/archives']) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.archive-toggle .cabinet').hover();
      await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '1');
      await page.waitForTimeout(500);
      const widths = await page.locator('.archive-toggle .archive-label-clip').evaluate((clip) => ({
        clip: clip.getBoundingClientRect().width,
        label: (clip.firstElementChild as HTMLElement).scrollWidth,
      }));
      expect(widths.clip, `${width}px ${path}`).toBeGreaterThanOrEqual(widths.label);
    }
  }
});

test('present mode leads to the archive', async ({ page }) => {
  await page.goto('/');
  const cabinetLink = page.getByRole('link', { name: 'from the archives', exact: true });
  await expect(cabinetLink).toHaveAttribute('href', '/archives');
  await expect(cabinetLink).toHaveAttribute('data-mode', 'present');
});

test('archive mode leads home', async ({ page }) => {
  for (const path of ['/archives', '/archives/archived-fixture-newer']) {
    await page.goto(path);
    const cabinetLink = page.getByRole('link', { name: 'back to the present', exact: true });
    await expect(cabinetLink).toHaveAttribute('href', '/');
    await expect(cabinetLink).toHaveAttribute('data-mode', 'archive');
  }
});

test('trailing slash is archive mode', async ({ page }) => {
  await page.goto('/archives/');
  await expect(page.locator('.archive-toggle')).toHaveAttribute('data-mode', 'archive');
});

test('hover opens the drawer and reveals the label', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'hover needs a mouse');
  await page.goto('/');
  expect(await drawerIsOpen(page)).toBe(false);
  expect(await labelClipWidth(page)).toBeLessThanOrEqual(1);
  await page.locator('.archive-toggle .cabinet').hover();
  await expect.poll(() => drawerIsOpen(page)).toBe(true);
  await expect(page.locator('.archive-toggle .archive-label')).toHaveText('... from the archives');
  await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '1');
});

test('archive cabinet rests open and closes on hover', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'hover needs a mouse');
  await page.goto('/archives');
  expect(await drawerIsOpen(page)).toBe(true);
  await page.locator('.archive-toggle .cabinet').hover();
  await expect.poll(() => drawerIsOpen(page)).toBe(false);
  await expect(page.locator('.archive-toggle .archive-label')).toHaveText('... back to the present');
  await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '1');
});

test('keyboard reaches and follows the cabinet', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'keyboard flow checked on desktop');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.archive-toggle')).toBeFocused();
  await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/archives$/);
});

test('touch screens show only the icon', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'touch only');
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
  expect(await labelClipWidth(page)).toBeLessThanOrEqual(1);
  await page.locator('.archive-toggle .cabinet').tap();
  await expect(page).toHaveURL(/\/archives$/);
});

test('reduced motion removes the animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const selector of ['.archive-toggle .archive-label', '.archive-toggle .drawer-top']) {
    const durations = await page.locator(selector).evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(durations, selector).toMatch(/^0s(, 0s)*$/);
  }
});

test('cabinet follows the theme colours', async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    await page.addInitScript((savedTheme) => localStorage.setItem('theme', savedTheme), theme);
    for (const path of ['/', '/archives']) {
      await page.goto(path);
      const colours = await page.evaluate(() => {
        const cabinet = document.querySelector('.archive-toggle');
        return {
          cabinet: cabinet ? getComputedStyle(cabinet).color : 'missing',
          text: getComputedStyle(document.body).color,
        };
      });
      expect(colours.cabinet, `${theme} ${path}`).toBe(colours.text);
    }
  }
});
