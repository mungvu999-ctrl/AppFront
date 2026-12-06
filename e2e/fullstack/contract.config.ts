import { defineConfig, devices } from '@playwright/test';

import {
  ACTION_TIMEOUT_MS,
  CHAIN_TIMEOUT_MS,
  EXPECT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  readBaseUrl,
} from './env';

/* Contract suite (spec v2, `.e2e/plan/test-plan.md`) on AppBack compose. Two profiles, chosen by tag:
   `--grep @fs-a` (ML_BACKEND=fake) and `--grep @fs-b --workers=1` (DRAWING_SET_ENABLED=true, real ML).
   Trace stays off: the 3D page hangs the trace step and traces hold session secrets. `E2E_TRACE=1` keeps traces of
   failed non-3D tests on the owner's machine only. */
export default defineConfig({
  testDir: './contract',
  testMatch: /\.e2e\.ts$/,
  fullyParallel: true,
  workers: 2,
  retries: 0,
  forbidOnly: true,
  timeout: CHAIN_TIMEOUT_MS,
  expect: { timeout: EXPECT_TIMEOUT_MS },
  globalSetup: './contract.globalSetup.ts',
  outputDir: '../../test-results/fullstack-contract',
  reporter: [
    ['list'],
    ['json', { outputFile: '../../test-results/fullstack-contract/report.json' }],
    ['html', { outputFolder: '../../playwright-report/fullstack-contract', open: 'never' }],
  ],
  use: {
    baseURL: readBaseUrl(),
    actionTimeout: ACTION_TIMEOUT_MS,
    navigationTimeout: NAVIGATION_TIMEOUT_MS,
    trace: process.env.E2E_TRACE === '1' ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
    // Video needs Playwright's ffmpeg, which this machine does not have (2026-12-01 run); screenshots are the evidence.
    video: process.env.E2E_VIDEO === '1' ? 'retain-on-failure' : 'off',
    acceptDownloads: true,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
