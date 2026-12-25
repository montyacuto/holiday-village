import { defineConfig, devices } from "@playwright/test";
const live = process.env.LIVE_URL?.replace(/\/?$/, "/");
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.js",
  timeout: 60000,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: live || "http://127.0.0.1:4173/holiday-village/",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "iPhone WebKit", use: { ...devices["iPhone 13"] } },
    { name: "Chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: live
    ? undefined
    : {
        command: "npm start",
        url: "http://127.0.0.1:4173/holiday-village/",
        reuseExistingServer: !process.env.CI,
      },
});
