import { test, expect, type Page } from '@playwright/test';

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

const widths = [320, 375, 414, 600, 768, 820, 1024, 1032, 1100, 1199, 1200, 1280, 1440, 1920];
const paths = ['/', '/archives', '/posts/current-fixture', '/archives/archived-fixture-newer'];

function rectanglesIntersect(first: Rectangle, second: Rectangle): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

async function requireBox(page: Page, selector: string): Promise<Rectangle> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return box;
}

async function openTallPage(page: Page, path: string, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'body::after { content: ""; display: block; height: 3000px; flex: none; }' });
}

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'resizes the viewport itself');
});

test('cabinet never overlaps the wordmark at rest', async ({ page }) => {
  test.setTimeout(240000);
  for (const width of widths) {
    for (const path of paths) {
      await openTallPage(page, path, width);
      await page.mouse.move(width - 2, 899);
      const cabinetAtTop = await requireBox(page, '.archive-toggle .cabinet');
      const wordmarkAtTop = await requireBox(page, '#shrinking-link');
      expect(rectanglesIntersect(cabinetAtTop, wordmarkAtTop), `${width}px ${path} at top`).toBe(false);
      await page.evaluate(() => window.scrollTo(0, 2000));
      await page.waitForTimeout(400);
      const cabinetScrolled = await requireBox(page, '.archive-toggle .cabinet');
      const wordmarkScrolled = await requireBox(page, '#shrinking-link');
      expect(rectanglesIntersect(cabinetScrolled, wordmarkScrolled), `${width}px ${path} scrolled`).toBe(false);
    }
  }
});

test('wordmark always fits on screen', async ({ page }) => {
  test.setTimeout(240000);
  for (const width of widths) {
    for (const path of paths) {
      await openTallPage(page, path, width);
      const wordmarkBox = await requireBox(page, '#shrinking-link');
      expect(wordmarkBox.x, `${width}px ${path} left edge`).toBeGreaterThanOrEqual(0);
      expect(wordmarkBox.x + wordmarkBox.width, `${width}px ${path} right edge`).toBeLessThanOrEqual(width);
    }
  }
});

test('from 1000px {un} hangs as far as the cabinet allows', async ({ page }) => {
  test.setTimeout(120000);
  const cabinetClearance = 72;
  for (const width of [1000, 1032, 1100, 1199, 1200, 1280, 1440, 1920]) {
    for (const path of paths) {
      await openTallPage(page, path, width);
      const edges = await page.evaluate(() => {
        const left = (selector: string) => document.querySelector(selector)?.getBoundingClientRect().left ?? NaN;
        return {
          prefixStart: left('#shrinking-link .wordmark-prefix'),
          structuredStart: left('#shrinking-link .wordmark-root'),
          textStart: left('main :is(h1, h2)'),
        };
      });
      const label = `${width}px ${path}`;
      expect(edges.prefixStart, `${label} {un} clears the cabinet`).toBeGreaterThanOrEqual(cabinetClearance - 1);
      expect(edges.structuredStart, `${label} s never left of the text`).toBeGreaterThanOrEqual(edges.textStart - 2);
      const sAligned = Math.abs(edges.structuredStart - edges.textStart) <= 2;
      const hangsToCabinet = Math.abs(edges.prefixStart - cabinetClearance) <= 1;
      expect(sAligned || hangsToCabinet, `${label} s aligned or {un} pulled to the cabinet`).toBe(true);
    }
  }
});

test('wordmark keeps its size on tablets', async ({ page }) => {
  for (const width of [1000, 1032, 1100]) {
    await openTallPage(page, '/', width);
    const fontSize = await page.locator('#shrinking-link').evaluate((wordmark) => parseFloat(getComputedStyle(wordmark).fontSize));
    expect(fontSize, `${width}px`).toBeGreaterThanOrEqual(Math.min(128, (width - 152) / 7) - 1);
  }
});

test('s lines up with the post text from 1280px', async ({ page }) => {
  for (const width of [1280, 1440, 1920]) {
    for (const path of paths) {
      await openTallPage(page, path, width);
      const offset = await page.evaluate(() => {
        const left = (selector: string) => document.querySelector(selector)?.getBoundingClientRect().left ?? NaN;
        return left('#shrinking-link .wordmark-root') - left('main :is(h1, h2)');
      });
      expect(Math.abs(offset), `${width}px ${path}`).toBeLessThanOrEqual(2);
    }
  }
});

test('expanded label stays clear of the wordmark from 1200px', async ({ page }) => {
  for (const width of [1200, 1280, 1440]) {
    for (const path of ['/', '/posts/current-fixture']) {
      await openTallPage(page, path, width);
      await page.locator('.archive-toggle .cabinet').hover();
      await expect(page.locator('.archive-toggle .archive-label')).toHaveCSS('opacity', '1');
      const labelBox = await requireBox(page, '.archive-toggle .archive-label');
      const wordmarkBox = await requireBox(page, '#shrinking-link');
      expect(rectanglesIntersect(labelBox, wordmarkBox), `${width}px ${path}`).toBe(false);
    }
  }
});

test('below 1200px the expanded label sits on solid paper', async ({ page }) => {
  await openTallPage(page, '/', 1024);
  const colours = await page.evaluate(() => {
    const label = document.querySelector('.archive-toggle .archive-label');
    return {
      label: label ? getComputedStyle(label).backgroundColor : 'missing',
      paper: getComputedStyle(document.body).backgroundColor,
    };
  });
  expect(colours.label).toBe(colours.paper);
});
