import { defineConfig, devices } from "@playwright/test";

/**
 * Starts the real stack (Django API on a fresh SQLite file + Angular dev server) and drives it
 * in Chromium. Locally you can point at an installed Chrome with CHROME_PATH=/usr/bin/google-chrome.
 */
const python = process.env.PYTHON ?? "python";
const db = "e2e.sqlite3";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1, // the tests share one database
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4200",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
      },
    },
  ],
  webServer: [
    {
      command: `rm -f ${db} && ${python} manage.py migrate --noinput && ${python} manage.py seed_demo && ${python} manage.py runserver 8000 --noreload`,
      cwd: "../backend",
      env: { DATABASE_URL: `sqlite:///${db}` },
      url: "http://localhost:8000/api/",
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: "npx ng serve --port 4200",
      cwd: "../frontend",
      url: "http://localhost:4200",
      timeout: 240_000,
      reuseExistingServer: false,
    },
  ],
});
