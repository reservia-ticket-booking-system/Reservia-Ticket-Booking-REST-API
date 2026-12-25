import { defineConfig, devices } from "@playwright/test";
import { api, site } from "./tests/setup/settings.mjs";

const browser = { channel: "msedge" };

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: site,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "laptop",
      testIgnore: /phone\.spec/,
      use: { ...devices["Desktop Edge"], ...browser },
    },
    {
      name: "phone",
      testMatch: /phone\.spec/,
      use: { ...devices["Pixel 7"], ...browser },
    },
  ],
  webServer: [
    {
      name: "backend",
      command: "node tests/setup/backend.mjs",
      url: `${api}/health`,
      timeout: 120_000,
    },
    {
      name: "website",
      command: `pnpm exec next start -p ${new URL(site).port}`,
      url: `${site}/about`,
      env: { API_URL: api, SITE_URL: site },
    },
  ],
});
