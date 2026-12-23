import { defineConfig, devices } from "@playwright/test"

/**
 * Local:      pnpm build && pnpm test:e2e   (starts the site on :3970; /api is proxied to the live Python API)
 * Production: BASE_URL=https://lectern-document-assistant.vercel.app pnpm test:e2e
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:3970"

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } }, testMatch: /mobile\.spec/ },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: "pnpm start --port 3970", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
})
