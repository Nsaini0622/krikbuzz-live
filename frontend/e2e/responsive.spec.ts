
import {
  test,
  expect,
} from "@playwright/test";

const viewports = [
  {
    name: "Small mobile",
    width: 320,
    height: 568,
  },
  {
    name: "Standard mobile",
    width: 375,
    height: 812,
  },
  {
    name: "Large mobile",
    width: 430,
    height: 932,
  },
  {
    name: "Tablet",
    width: 768,
    height: 1024,
  },
  {
    name: "Laptop",
    width: 1366,
    height: 768,
  },
  {
    name: "Desktop",
    width: 1920,
    height: 1080,
  },
];

for (const viewport of viewports) {
  test(
    `${viewport.name}: responsive match centre`,
    async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await page.goto("/");

      await expect(
        page.getByRole("heading", {
          name: "Wicket Alerts",
        })
      ).toBeVisible({
        timeout: 30000,
      });

      await expect(
        page.locator("#match-centre")
      ).toBeVisible();

      await expect(
        page.locator("#ask-match")
      ).toBeVisible();

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          window.innerWidth
      );

      expect(
        overflow,
        "Unexpected horizontal page overflow"
      ).toBeLessThanOrEqual(1);

      await page.screenshot({
        path:
          `test-results/responsive-${viewport.width}.png`,
        fullPage: true,
      });
    }
  );
}
