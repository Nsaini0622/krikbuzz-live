import {
  defineConfig,
  devices,
} from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",

  fullyParallel: false,

  timeout: 60000,

  retries: 0,

  reporter: "list",

  use: {
    baseURL: "http://localhost:4173",

    trace: "retain-on-failure",

    serviceWorkers: "allow",
  },

  projects: [
    {
      name: "chromium",

      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],

  webServer: {
    command:
      "npm run preview -- --host localhost",

    url: "http://localhost:4173",

    reuseExistingServer: true,

    timeout: 30000,
  },
});