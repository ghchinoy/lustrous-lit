import { defineConfig, devices } from "@playwright/test";

// Accessibility checks: axe-core over every Storybook story (light + dark), plus
// cross-browser heading semantics checks (chromium, firefox, webkit in CI or via LUSTROUS_BROWSERS).
// Requires `pnpm build-storybook` first. Set CHROMIUM_PATH to use a system Chromium.
const executablePath = process.env.CHROMIUM_PATH || undefined;
const headingBrowsers = (
  process.env.LUSTROUS_BROWSERS || (process.env.CI ? "chromium,firefox,webkit" : "chromium")
)
  .split(",")
  .map((b) => b.trim()) as ("chromium" | "firefox" | "webkit")[];

const DEVICE_BY_BROWSER = {
  chromium: { ...devices["Desktop Chrome"], launchOptions: { executablePath } },
  firefox: { ...devices["Desktop Firefox"] },
  webkit: { ...devices["Desktop Safari"] },
} as const;

export default defineConfig({
  testDir: "tests/a11y",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { outputFolder: "playwright-report-a11y", open: "never" }]],
  use: {
    baseURL: "http://localhost:6008",
    viewport: { width: 1024, height: 640 },
  },
  projects: [
    {
      name: "stories-chromium",
      testMatch: /stories\.spec\.ts/,
      use: DEVICE_BY_BROWSER.chromium,
    },
    ...headingBrowsers.map((browser) => ({
      name: `headings-${browser}`,
      testMatch: /headings\.spec\.ts/,
      use: DEVICE_BY_BROWSER[browser],
    })),
  ],
  webServer: {
    command: "node scripts/serve-static.mjs storybook-static 6008",
    url: "http://localhost:6008/index.json",
    reuseExistingServer: !process.env.CI,
  },
});
