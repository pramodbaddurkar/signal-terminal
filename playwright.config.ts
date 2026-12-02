import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'*.spec.ts',workers:1,
  use:{baseURL:'http://127.0.0.1:3100',launchOptions:process.env.SIGNAL_CHROME_PATH?{executablePath:process.env.SIGNAL_CHROME_PATH}:{}},
  webServer:{command:'npm run dev -- --hostname 127.0.0.1 --port 3100',url:'http://127.0.0.1:3100',reuseExistingServer:!process.env.CI},
});
