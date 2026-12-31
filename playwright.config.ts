import { defineConfig } from "@playwright/test";

// E2E-Suite: prüft die gebaute Web-Ausgabe (dist/) im echten Browser.
// Läuft nur lokal/CI – nicht Teil des Auslieferungspakets.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4321",
    locale: "de-DE",
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tools/serve-dist.mjs 4321",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
