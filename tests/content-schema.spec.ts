import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';

test('build rejects unknown frontmatter fields', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one build is enough');
  test.setTimeout(180000);
  const build = spawnSync('yarn', ['astro', 'build'], {
    env: { ...process.env, POSTS_DIR: './tests/fixtures/posts-with-unknown-field' },
    encoding: 'utf8',
  });
  const output = `${build.stdout}\n${build.stderr}`;
  expect(build.status, output).not.toBe(0);
  expect(output).toContain('misspelled-flag-fixture');
  expect(output).toMatch(/unrecognized key.*archive/i);
});
