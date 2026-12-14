import { defineConfig, devices } from '@playwright/test';

const fixtureServerUrl = 'http://localhost:4322';
const noArchiveServerUrl = 'http://localhost:4323';
const hiddenArchiveSpec = 'archive-hidden.spec.ts';

process.env.POSTS_FIXTURES_ONLY = 'true';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'yarn astro build && yarn astro preview --port 4322 --ignore-lock',
      env: { POSTS_DIR: './tests/fixtures/posts' },
      url: fixtureServerUrl,
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: 'yarn astro build && yarn astro preview --port 4323 --ignore-lock',
      env: { POSTS_DIR: './tests/fixtures/posts-without-archive' },
      url: noArchiveServerUrl,
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
  projects: [
    {
      name: 'desktop',
      testIgnore: hiddenArchiveSpec,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: fixtureServerUrl },
    },
    {
      name: 'mobile',
      testIgnore: hiddenArchiveSpec,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
        baseURL: fixtureServerUrl,
      },
    },
    {
      name: 'no-archive',
      testMatch: hiddenArchiveSpec,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: noArchiveServerUrl },
    },
  ],
});
