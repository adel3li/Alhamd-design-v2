import { defineConfig } from '@playwright/test';

// Browser tests. Run with `bun run test:e2e`. The dev server is started for the run.
export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 120_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3000/',
    trace: 'off',
    screenshot: 'off'
  },
  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:3000/',
    reuseExistingServer: true,
    timeout: 60_000
  }
});
