import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './browser',
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4189',
    channel: process.env.CHROME_CHANNEL || 'chrome',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node server/index.js',
    url: 'http://127.0.0.1:4189/api/health',
    env: { PORT: '4189', DB_PATH: ':memory:', HOST: '127.0.0.1' },
    reuseExistingServer: false,
  },
})
