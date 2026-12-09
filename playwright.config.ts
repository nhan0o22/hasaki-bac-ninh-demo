import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4183/hasaki-bac-ninh-demo/';
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 45_000,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: {
    command:
      'npx vite preview --mode pages --host 127.0.0.1 --base /hasaki-bac-ninh-demo/ --port 4183 --strictPort',
    url: baseURL,
    timeout: 45000,
  },
});
