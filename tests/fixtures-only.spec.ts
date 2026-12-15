import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const fixturePostsDirectory = 'tests/fixtures/posts';
const refusedBuildOutput = 'node_modules/.astro-tests/refused-build/dist';

function fixturePostSlugs(): Set<string> {
  const postFiles = readdirSync(fixturePostsDirectory, { recursive: true, encoding: 'utf8' }).filter((fileName) =>
    /\.mdx?$/.test(fileName),
  );
  return new Set(postFiles.map((fileName) => path.basename(fileName, path.extname(fileName))));
}

test('test builds refuse posts from outside tests/fixtures', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough');
  test.setTimeout(120000);
  const forbiddenPostsDirectories = [undefined, './src/content/posts', './tests/fixtures/../../src/content/posts'];
  for (const forbiddenPostsDirectory of forbiddenPostsDirectories) {
    const environment: NodeJS.ProcessEnv = { ...process.env, POSTS_DIR: forbiddenPostsDirectory };
    if (forbiddenPostsDirectory === undefined) delete environment.POSTS_DIR;
    const build = spawnSync('yarn', ['astro', 'build', '--outDir', refusedBuildOutput], { env: environment, encoding: 'utf8' });
    const output = `${build.stdout}\n${build.stderr}`;
    expect(build.status, `POSTS_DIR=${forbiddenPostsDirectory}\n${output}`).not.toBe(0);
    expect(output).toContain('may only use simulated posts from tests/fixtures/');
  }
});

test('served pages link only to fixture posts', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough');
  const knownSlugs = fixturePostSlugs();
  for (const pagePath of ['/', '/archives', '/about']) {
    await page.goto(pagePath);
    const postLinks = await page
      .locator('a[href^="/posts/"], a[href^="/archives/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    for (const postLink of postLinks) {
      const slug = postLink.replace(/^\/(posts|archives)\//, '').replace(/\/$/, '');
      expect(knownSlugs, `${pagePath} links to ${postLink}`).toContain(slug);
    }
  }
});
