import { defineConfig, devices } from '@playwright/test';

const chromium = process.env.CHROMIUM_PATH;
const browser = process.env.MATCHROOM_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const desktop = devices[browser === 'webkit' ? 'Desktop Safari' : 'Desktop Chrome'];

export default defineConfig({
  testDir: './tests/browser',
  timeout: 120_000,
  expect: { timeout: 12_000 },
  workers: 2,
  fullyParallel: false,
  use: {
    baseURL: 'http://localhost:3100',
    launchOptions: browser === 'chromium' && chromium ? { executablePath: chromium } : undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...desktop, defaultBrowserType: browser, viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: browser } },
    { name: 'tablet', use: { ...devices['iPad Mini'], defaultBrowserType: browser } },
  ],
  webServer: {
    command: 'PORT=3100 npm start',
    url: 'http://localhost:3100/api/health',
    reuseExistingServer: true,
    timeout: 30000,
  },
});
