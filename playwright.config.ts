import { defineConfig, devices } from '@playwright/test';

const STUDENT_ID = process.env.STUDENT_ID || '23120256';
const RUN_TIMESTAMP = process.env.RUN_TIMESTAMP || new Date().toISOString();
const FEATURE_LABEL = process.env.PW_FEATURE || 'ALL';
const BROWSER_LABEL = process.env.PW_BROWSER || '';
const HTML_REPORT_DIR = process.env.PW_HTML_REPORT_DIR || 'html-reports/latest';
const TEST_DIR = process.env.PW_TEST_DIR || './tests/specs';

export default defineConfig({
  testDir: TEST_DIR,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },

  // Layer 1: Playwright Native Report Metadata
  metadata: {
    runBy: `Run by: ${STUDENT_ID}`,
    studentId: STUDENT_ID,
    executedAtISO: RUN_TIMESTAMP,
    feature: FEATURE_LABEL,
    browser: BROWSER_LABEL || 'chromium,firefox,webkit',
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: HTML_REPORT_DIR, open: 'never' }],
    [
      './reporters/attribution-reporter.ts',
      {
        studentId: STUDENT_ID,
        reportDir: HTML_REPORT_DIR,
        feature: FEATURE_LABEL,
        browser: BROWSER_LABEL,
        timestamp: RUN_TIMESTAMP,
      },
    ],
  ],

  use: {
    baseURL: process.env.WEB_BASE_URL || 'http://localhost:5173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    viewport: { width: 1280, height: 720 },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
