import { defineConfig, devices } from '@playwright/test';

const basePath = process.env.HBN_TEST_BASE ?? '/hasaki-bac-ninh-demo/';
if (!/^\/[a-z0-9-]+\/$/.test(basePath)) throw new Error('Invalid HBN_TEST_BASE');
const baseURL = `http://127.0.0.1:4183${basePath}`;
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 45_000,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: {
    command: `npx vite preview --mode pages --host 127.0.0.1 --base ${basePath} --port 4183 --strictPort`,
    url: baseURL,
    timeout: 45000,
  },
});
