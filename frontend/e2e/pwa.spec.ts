import {
  test,
  expect,
} from "@playwright/test";

test(
  "PWA manifest is available",
  async ({ page, request }) => {
    await page.goto("/");

    const manifestLink =
      page.locator(
        'link[rel="manifest"]'
      );

    await expect(
      manifestLink
    ).toHaveCount(1);

    const href =
      await manifestLink.getAttribute(
        "href"
      );

    expect(href).toBeTruthy();

    const response =
      await request.get(
        new URL(
          href!,
          page.url()
        ).href
      );

    expect(response.ok()).toBe(true);

    const manifest =
      await response.json();

    expect(
      manifest.display
    ).toBe("standalone");

    expect(
      manifest.icons.length
    ).toBeGreaterThanOrEqual(2);
  }
);

test(
  "service worker activates",
  async ({ page }) => {
    await page.goto("/");

    await expect.poll(
      async () =>
        page.evaluate(async () => {
          const registration =
            await navigator.serviceWorker
              .getRegistration();

          return (
            registration?.active?.state
          );
        }),

      {
        timeout: 30000,
      }
    ).toBe("activated");
  }
);

test(
  "saved scorecard survives offline reload",
  async ({ page, context }) => {
    await page.goto("/");

    await expect.poll(
      async () =>
        page.evaluate(() =>
          Boolean(
            localStorage.getItem(
              "krikbuzz:offline:v1:demo"
            )
          )
        ),

      {
        timeout: 30000,
      }
    ).toBe(true);

    await expect.poll(
      async () =>
        page.evaluate(() =>
          Boolean(
            navigator.serviceWorker
              .controller
          )
        ),

      {
        timeout: 30000,
      }
    ).toBe(true);

    try {
      await context.setOffline(true);

      await page.reload({
        waitUntil: "domcontentloaded",
      });

      await expect(
        page.getByRole("region", {
          name: "Offline scorecard",
        })
      ).toBeVisible();

      await expect(
        page.getByText(
          "Showing previously saved data.",
          {
            exact: false,
          }
        )
      ).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  }
);

test(
  "notification settings are visible",
  async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "Wicket Alerts",
      })
    ).toBeVisible({
      timeout: 30000,
    });
  }
);

test(
  "Ask the Match remains accessible",
  async ({ page }) => {
    await page.goto("/");

    await expect(
      page.locator("#ask-match")
    ).toBeVisible({
      timeout: 30000,
    });
  }
);