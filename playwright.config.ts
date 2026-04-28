import { defineConfig, devices } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const webRoot = __dirname;
const apiRoot = path.resolve(webRoot, '..', 'api');
const e2eDbPath = path.join(apiRoot, '.e2e_test.db');
try {
  fs.unlinkSync(e2eDbPath);
} catch {
  /* absent : OK */
}
const databaseUrl = `sqlite+aiosqlite:///${e2eDbPath.replace(/\\/g, '/')}`;

const apiEnv = {
  ...process.env,
  USE_SQLITE_FALLBACK: 'false',
  DATABASE_URL: databaseUrl,
  ADMIN_USERNAME: process.env.E2E_ADMIN_USERNAME ?? 'e2e_admin',
  BOOTSTRAP_ADMIN_PASSWORD: process.env.E2E_ADMIN_PASSWORD ?? 'E2eTest!2026',
  JWT_SECRET: 'e2e-jwt-secret-min-32-characters-long!!',
  ENCRYPTION_DEK: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  CORS_ORIGINS: 'http://127.0.0.1:4201',
};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [['html', { open: 'never' }], ['list']],
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://127.0.0.1:4201',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: 'py -3 -m uvicorn app.main:app --host 127.0.0.1 --port 8001',
      cwd: apiRoot,
      url: 'http://127.0.0.1:8001/health',
      env: apiEnv,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: 'npx ng serve --host 127.0.0.1 --port 4201 --proxy-config proxy.e2e.conf.json',
      cwd: webRoot,
      url: 'http://127.0.0.1:4201/',
      reuseExistingServer: false,
      timeout: 300_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
