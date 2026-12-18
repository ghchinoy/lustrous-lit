import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const EXPECTED_HEADINGS = [
  { level: 1, name: "Document Title" },
  { level: 2, name: "Overview" },
  { level: 3, name: "Subtopic" },
  { level: 4, name: "Detail Group" },
  { level: 5, name: "Nested Item" },
  { level: 6, name: "Footnote Group" },
] as const;

test.describe("lustrous-text[heading] semantics", () => {
  test("exposes role='heading', aria-level 1-6, aria-labelledby names, and passes axe heading rules without duplicates", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/iframe.html?id=primitives-text--headings&viewMode=story&globals=theme:light");
    await page.waitForSelector("#storybook-root > *", { state: "attached" });
    await page.evaluate(() => document.fonts.ready);

    // Every heading 1..6 is detected by Playwright getByRole with exact level and reflected host attributes.
    for (const { level, name } of EXPECTED_HEADINGS) {
      const heading = page.getByRole("heading", { level, name });
      await expect(heading).toHaveCount(1);
      await expect(heading).toBeVisible();
      await expect(heading).toHaveAttribute("role", "heading");
      await expect(heading).toHaveAttribute("aria-level", String(level));
    }

    // No duplicate heading announcements/nodes in the accessibility tree.
    await expect(page.getByRole("heading")).toHaveCount(EXPECTED_HEADINGS.length);

    // Light-DOM aria-labelledby referencing a <lustrous-text heading="2" id="..."> host resolves cleanly.
    const region = page.getByRole("region", { name: "Overview" });
    await expect(region).toHaveCount(1);
    await expect(region).toBeVisible();

    // axe-core recognizes heading semantics, heading hierarchy, and landmark-one-main / page-has-heading-one.
    // Single-frame story: legacy mode avoids spawning an extra about:blank finishRun tab in Firefox/Docker.
    const results = await new AxeBuilder({ page })
      .setLegacyMode(true)
      .withRules([
        "page-has-heading-one",
        "heading-order",
        "empty-heading",
        "aria-roles",
        "aria-allowed-attr",
        "aria-valid-attr-value",
      ])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});
