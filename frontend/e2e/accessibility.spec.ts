
import {
  test,
  expect,
} from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

const tags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

test(
  "Home page accessibility audit",
  async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "Wicket Alerts",
      })
    ).toBeVisible({
      timeout: 30000,
    });

    const results = await new AxeBuilder({
      page,
    })
      .withTags(tags)
      .analyze();

    console.log(
      JSON.stringify(
        results.violations.map(
          (violation) => ({
            id: violation.id,
            impact: violation.impact,
            description: violation.description,
            targets: violation.nodes.map(
              (node) => node.target
            ),
          })
        ),
        null,
        2
      )
    );

    expect(results.violations).toEqual([]);
  }
);

test(
  "Login page accessibility audit",
  async ({ page }) => {
    await page.goto("/login");

    await expect(
      page.getByRole("main")
    ).toBeVisible();

    const results = await new AxeBuilder({
      page,
    })
      .withTags(tags)
      .analyze();

    expect(results.violations).toEqual([]);
  }
);

test(
  "Signup page accessibility audit",
  async ({ page }) => {
    await page.goto("/signup");

    await expect(
      page.getByRole("main")
    ).toBeVisible();

    const results = await new AxeBuilder({
      page,
    })
      .withTags(tags)
      .analyze();

    expect(results.violations).toEqual([]);
  }
);

test(
  "Skip link supports keyboard navigation",
  async ({ page }) => {
    await page.goto("/");

    const skipLink = page.getByRole("link", {
      name: "Skip to match centre",
    });

    await page.keyboard.press("Tab");

    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(
      /#match-centre$/
    );

    await expect(
      page.locator("#match-centre")
    ).toBeFocused();
  }
);

test(
  "Mobile accessibility audit",
  async ({ page }) => {
    await page.setViewportSize({
      width: 375,
      height: 812,
    });

    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "Wicket Alerts",
      })
    ).toBeVisible({
      timeout: 30000,
    });

    const results = await new AxeBuilder({
      page,
    })
      .withTags(tags)
      .analyze();

    expect(results.violations).toEqual([]);
  }
);

