import { defineConfig, devices } from "@playwright/test";
import { ADMIN_STATE, BASE_URL, FAKE_CLOUDINARY } from "./tests/e2e/env";

// Run `npm run build` first: these tests exercise the production server.
// PLAYWRIGHT_CHANNEL="" uses Playwright's own Chromium instead of installed Chrome.
const channel = process.env.PLAYWRIGHT_CHANNEL ?? "chrome";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: "list",
  use: { baseURL: BASE_URL, channel: channel || undefined, trace: process.env.TRACE ? "retain-on-failure" : "off" },
  webServer: [
    { command: "node --import tsx tests/e2e/fake-cloudinary.ts", url: FAKE_CLOUDINARY },
    { command: "node --import tsx tests/e2e/server.ts", url: BASE_URL },
  ],
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    { name: "desktop", testMatch: ["store.spec.ts", "admin.spec.ts", "security.spec.ts", "layout.spec.ts", "photos.spec.ts"], dependencies: ["setup"], use: { viewport: { width: 1280, height: 800 } } },
    { name: "mobile", testMatch: ["store.spec.ts", "admin.spec.ts"], dependencies: ["setup"], use: { ...devices["Pixel 7"], channel: channel || undefined } },
    // Changes site-wide settings, so it runs alone at the end.
    { name: "settings", testMatch: "settings.spec.ts", dependencies: ["desktop", "mobile"], use: { storageState: ADMIN_STATE } },
  ],
});
