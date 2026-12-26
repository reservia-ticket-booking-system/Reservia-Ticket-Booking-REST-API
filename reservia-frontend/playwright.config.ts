import { defineConfig, devices } from "@playwright/test";
import {
  api,
  googleClientId,
  site,
  siteWithGoogle,
} from "./tests/setup/settings.mjs";

const browser = { channel: "msedge" };

const drawsIn3d = /(landing|pictures|profile)\.spec/;

function website(name: string, address: string, clientId: string) {
  return {
    name,
    command: `pnpm exec next start -p ${new URL(address).port}`,
    url: `${address}/about`,
    env: { API_URL: api, SITE_URL: address, GOOGLE_CLIENT_ID: clientId },
  };
}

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
      testIgnore: [/phone\.spec/, drawsIn3d],
      use: { ...devices["Desktop Edge"], ...browser },
    },
    {
      name: "phone",
      testMatch: /phone\.spec/,
      use: { ...devices["Pixel 7"], ...browser },
    },
    {
      name: "3d",
      testMatch: drawsIn3d,
      workers: 1,
      use: { ...devices["Desktop Edge"], ...browser },
    },
  ],
  webServer: [
    {
      name: "backend",
      command: "node tests/setup/backend.mjs",
      url: `${api}/health`,
      timeout: 120_000,
    },
    website("website", site, ""),
    website("website with Google", siteWithGoogle, googleClientId),
  ],
});
