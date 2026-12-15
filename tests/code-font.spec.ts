import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const codePost = '/posts/current-fixture';
const pagesWithoutCode = ['/', '/about', '/archives/archived-fixture-newer'];
const fontsDirectory = path.join(import.meta.dirname, '..', 'src', 'assets', 'fonts');

async function openWithFonts(page: Page, pagePath: string) {
  await page.goto(pagePath);
  await page.evaluate(() => document.fonts.ready);
}

async function firstFamily(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((element) => getComputedStyle(element).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''));
}

const withoutHash = (family: string) => family.replace(/-[0-9a-f]{16}$/, '');

async function fontFaceUrl(page: Page, family: string) {
  return page.evaluate((wantedFamily) => {
    for (const sheet of [...document.styleSheets]) {
      for (const rule of [...sheet.cssRules]) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        const ruleFamily = rule.style.getPropertyValue('font-family').trim().replace(/^["']|["']$/g, '');
        const source = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/);
        if (ruleFamily === wantedFamily && source) return new URL(source[1], location.href).pathname;
      }
    }
    return null;
  }, family);
}

async function looksDifferentWithLigatures(page: Page, selector: string, ligatures: string) {
  const target = page.locator(selector).first();
  const before = await target.screenshot();
  await page.addStyleTag({ content: `${selector} { font-variant-ligatures: ${ligatures} !important; }` });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const after = await target.screenshot();
  return !before.equals(after);
}

test('code blocks use the code font with ligatures on', async ({ page }) => {
  await openWithFonts(page, codePost);
  const codeFamily = await firstFamily(page, 'pre code');
  expect(withoutHash(codeFamily)).toBe('Martian Mono Code');
  expect(await page.evaluate((family) => [...document.fonts].some((face) => face.family.replace(/["']/g, '') === family && face.status === 'loaded'), codeFamily)).toBe(true);
  expect(await page.locator('pre code').first().evaluate((element) => getComputedStyle(element).fontVariantLigatures)).toBe('normal');
  expect(await looksDifferentWithLigatures(page, 'pre code', 'none'), 'turning ligatures off changes how the block looks').toBe(true);
});

test('inline code uses the code font with ligatures off', async ({ page }) => {
  await openWithFonts(page, codePost);
  const inlineCode = '.prose :not(pre) > code';
  expect(await firstFamily(page, inlineCode)).toBe(await firstFamily(page, 'pre code'));
  expect(await page.locator(inlineCode).first().evaluate((element) => getComputedStyle(element).fontVariantLigatures)).toBe('none');
  expect(await looksDifferentWithLigatures(page, inlineCode, 'normal'), 'the inline text would form ligatures if they were on').toBe(true);
});

test('box-drawing characters in code blocks come from the code font', async ({ page }) => {
  await openWithFonts(page, codePost);
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument', { depth: -1 });
  const treeBlock = await page.locator('pre[data-language="zsh"] code').evaluate((element) => {
    element.setAttribute('data-test-tree', '');
    return element.textContent;
  });
  expect(treeBlock).toContain('├──');
  const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-test-tree] span' });
  const platformFonts = new Map<string, boolean>();
  for (const nodeId of nodeIds) {
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
    for (const font of fonts) platformFonts.set(font.familyName, font.isCustomFont);
  }
  const usedFonts = [...platformFonts.entries()];
  expect(usedFonts, 'the whole tree renders in one font').toHaveLength(1);
  const [[familyName, isCustomFont]] = usedFonts;
  expect(familyName).toMatch(/^Martian Mono/);
  expect(isCustomFont, 'a web font, not a system fallback').toBe(true);
});

test('the wordmark keeps its own font file and the code font is never preloaded', async ({ page, request }) => {
  await openWithFonts(page, codePost);
  const wordmarkFamily = await firstFamily(page, '.wordmark-prefix');
  const codeFamily = await firstFamily(page, 'pre code');
  expect(withoutHash(wordmarkFamily)).toBe('Martian Mono');
  expect(codeFamily).not.toBe(wordmarkFamily);

  const wordmarkUrl = await fontFaceUrl(page, wordmarkFamily);
  const codeUrl = await fontFaceUrl(page, codeFamily);
  expect(wordmarkUrl).not.toBeNull();
  expect(codeUrl).not.toBeNull();
  const served = async (url: string | null) => Buffer.from(await (await request.get(url!)).body());
  expect((await served(wordmarkUrl)).equals(readFileSync(path.join(fontsDirectory, 'martian-mono.woff2')))).toBe(true);
  expect((await served(codeUrl)).equals(readFileSync(path.join(fontsDirectory, 'martian-mono-code.woff2')))).toBe(true);

  const preloaded = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"]')].map((link) => new URL((link as HTMLLinkElement).href).pathname));
  expect(preloaded).toContain(wordmarkUrl);
  expect(preloaded).not.toContain(codeUrl);

  for (const pagePath of pagesWithoutCode) {
    await openWithFonts(page, pagePath);
    await page.waitForLoadState('networkidle');
    const downloaded = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname));
    expect(downloaded, pagePath).not.toContain(codeUrl);
  }
});

test('the code post has no console errors or warnings and no sideways scrolling', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await openWithFonts(page, codePost);
  expect(problems).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
