import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

const sharedContentModules = '.astro/content-modules.mjs';

function snapshotSharedContentModules(): { contents: string; modified: number } | null {
  if (!existsSync(sharedContentModules)) return null;
  return { contents: readFileSync(sharedContentModules, 'utf8'), modified: statSync(sharedContentModules).mtimeMs };
}

test('fixture builds never touch the dev server content files', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough');
  test.setTimeout(180000);
  const before = snapshotSharedContentModules();
  const build = spawnSync('yarn', ['astro', 'build'], {
    env: { ...process.env, POSTS_DIR: './tests/fixtures/posts-isolation-check' },
    encoding: 'utf8',
  });
  expect(build.status, `${build.stdout}\n${build.stderr}`).toBe(0);
  expect(snapshotSharedContentModules()).toEqual(before);
});
