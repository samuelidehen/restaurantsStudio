import { defineConfig, devices } from '@playwright/test';
import { DEMO } from './tests/e2e/demo.ts';

const PORT = 4321;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `pnpm exec tsx scripts/serve-dist.ts --port ${String(PORT)}`,
    url: `http://localhost:${String(PORT)}${DEMO}fr/`,
    reuseExistingServer: !process.env['CI'],
  },
});
