import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173/DietLog/',
    viewport: { width: 393, height: 852 },
    colorScheme: 'light',
    trace: 'off',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/DietLog/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
