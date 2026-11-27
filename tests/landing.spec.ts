import { test, expect } from "@playwright/test";

test.describe("Masonville Corner Store landing page", () => {
  test("serves metadata and structured data", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();

    await expect(page).toHaveTitle(/Masonville Corner Store/);

    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toContain("Cheapest gas");

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBe("https://www.masonvillecorner.ca/");

    const ldJsonRaw = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ldJsonRaw).toBeTruthy();
    const ldJson = JSON.parse(ldJsonRaw ?? "{}");
    expect(ldJson["@type"]).toBe("GasStation");
    expect(ldJson.aggregateRating.reviewCount).toBeGreaterThan(0);
  });

  test("shows primary calls to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Check Hours" })).toBeVisible();
    await expect(page.locator("#hero").getByRole("link", { name: "Get Directions" })).toBeVisible();
  });

  test("renders reviews section", async ({ page }) => {
    await page.goto("/");
    const cards = page.locator(".review-card");
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText("Elizabeth Bryan");
  });

  test("highlights the current day in hours table", async ({ page }) => {
    await page.goto("/");
    const today = new Intl.DateTimeFormat("en-CA", { weekday: "long" }).format(new Date());
    await expect(page.locator(`.hours-table__row[data-day="${today}"]`)).toHaveAttribute("data-current", "true");
  });

  test("applies critical CSS and design tokens without CSP violations", async ({ page }) => {
    const cspErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().includes("Content Security Policy")) {
        cspErrors.push(msg.text());
      }
    });

    await page.goto("/");

    const styles = await page.evaluate(() => {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const heroDisplay = getComputedStyle(document.querySelector(".hero")!).display;
      const btn = document.querySelector(".btn")!;
      const btnCs = getComputedStyle(btn);
      return {
        bodyBg,
        heroDisplay,
        btnBg: btnCs.backgroundColor,
        btnTextDecoration: btnCs.textDecorationLine,
      };
    });

    expect(cspErrors).toEqual([]);
    expect(styles.bodyBg).toBe("rgb(255, 249, 241)");
    expect(styles.heroDisplay).toBe("grid");
    expect(styles.btnBg).toBe("rgb(141, 90, 8)");
    expect(styles.btnTextDecoration).toBe("none");
  });

  test("keeps sections and cards visible with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const opacities = await page.evaluate(() => ({
      services: getComputedStyle(document.querySelector("#services")!).opacity,
      serviceCard: getComputedStyle(document.querySelector(".service-card")!).opacity,
      highlightCard: getComputedStyle(document.querySelector(".highlight-card")!).opacity,
    }));

    expect(opacities.services).toBe("1");
    expect(opacities.serviceCard).toBe("1");
    expect(opacities.highlightCard).toBe("1");
  });
});
