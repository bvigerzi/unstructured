import { test, expect } from '@playwright/test';

const codePost = '/posts/current-fixture';
const longCodeBlock = 'pre[data-language="bash"]';

test.beforeEach(async ({ page }) => {
  await page.goto(codePost);
  await page.evaluate(() => document.fonts.ready);
});

test('no code block scrolls sideways', async ({ page }) => {
  const codeBlocks = await page.locator('.prose pre').evaluateAll((blocks) =>
    blocks.map((block) => ({
      language: block.getAttribute('data-language'),
      hiddenWidth: block.scrollWidth - block.clientWidth,
    })),
  );
  expect(codeBlocks.length).toBeGreaterThan(0);
  for (const { language, hiddenWidth } of codeBlocks) {
    expect(hiddenWidth, `${language} block`).toBe(0);
  }
});

test('long lines wrap inside the block, with or without spaces to break at', async ({ page }) => {
  const lineRowCounts = await page.locator(`${longCodeBlock} .line`).evaluateAll((lines) =>
    lines.map((line) => new Set([...line.getClientRects(), ...[...line.children].flatMap((token) => [...token.getClientRects()])].map((rectangle) => Math.round(rectangle.top))).size),
  );
  const [shortLine, longCommand, closingLine, unbrokenValue] = lineRowCounts;
  expect(shortLine).toBe(1);
  expect(closingLine).toBe(1);
  expect(longCommand).toBeGreaterThan(1);
  expect(unbrokenValue).toBeGreaterThan(1);
});

test('wrapping keeps indentation and adds no line breaks to the text', async ({ page }) => {
  const codeLines = (await page.locator(`${longCodeBlock} code`).innerText()).trimEnd().split('\n');
  expect(codeLines).toHaveLength(4);
  expect(codeLines[1]).toMatch(/^ {4}simulated-command .* fourth-value$/);
});

for (const [description, selector] of [
  ['inline code', '.prose p > code'],
  ['quotes', '.prose blockquote p'],
  ['inline code in quotes', '.prose blockquote code'],
]) {
  test(`${description} wraps inside the text column`, async ({ page }) => {
    const overhangs = await page.locator(selector).evaluateAll((elements) =>
      elements.map((element) => {
        const columnRight = element.closest('p')!.getBoundingClientRect().right;
        const contents = document.createRange();
        contents.selectNodeContents(element);
        const rightEdges = [...element.getClientRects(), ...contents.getClientRects()].map((rectangle) => rectangle.right);
        return Math.max(...rightEdges) - columnRight;
      }),
    );
    expect(overhangs.length).toBeGreaterThan(0);
    for (const overhang of overhangs) expect(overhang).toBeLessThanOrEqual(0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}
