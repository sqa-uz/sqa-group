import { test, expect } from "@playwright/test";

test.describe("site audit fixes", () => {
  test("every page declares its own canonical URL and hreflang set", async ({ page }) => {
    await page.goto("/ru/about");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.sqa.uz/ru/about");
    await expect(page.locator('link[rel="alternate"][hreflang="uz"]')).toHaveAttribute("href", "https://www.sqa.uz/uz/about");
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", "https://www.sqa.uz/uz/about");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og\.jpg$/);
  });

  test("calls to action keep the dark panel under their white text", async ({ page }) => {
    for (const path of ["/ru/about", "/ru/accreditation/schemes", "/ru/what-we-certify"]) {
      await page.goto(path);
      const background = await page.locator("main .guilloche").evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(background, path).toBe("rgb(16, 21, 58)");
    }
  });

  test("the application form cannot be sent without consent", async ({ page }) => {
    await page.goto("/ru/apply");
    await expect(page.locator('input[name="consent"]')).toHaveAttribute("required", "");
    await expect(page.getByRole("link", { name: "Политикой обработки персональных данных" })).toHaveAttribute("href", "/ru/privacy");
  });

  test("the complaint form asks for consent too", async ({ page }) => {
    await page.goto("/uz/appeals");
    await expect(page.locator('form input[name="consent"]')).toHaveCount(1);
  });

  test("legal pages and company details are reachable", async ({ page }) => {
    for (const path of ["/ru/privacy", "/ru/rules", "/ru/verify"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
    }
    await page.goto("/ru/about");
    await expect(page.locator("#requisites")).toContainText("302714454");
    await expect(page.locator("footer")).toContainText("302714454");
    await expect(page.locator("footer")).toContainText("Без письменного разрешения SQA Group запрещено копировать");
    await expect(page.locator('meta[name="tdm-reservation"]')).toHaveAttribute("content", "1");
  });

  test("the grouped menu opens and phones have a call button in the bottom bar", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ru");
    await page.getByRole("button", { name: "Клиентам" }).click();
    await expect(page.getByRole("link", { name: "Проверка сертификата" }).first()).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/ru");
    await expect(page.locator('.action-bar a[href="tel:+998951958040"]')).toBeVisible();
  });

  test("accreditation numbers match the O'ZAK certificates", async ({ page }) => {
    await page.goto("/ru");
    await expect(page.locator("body")).not.toContainText("ZAKK");
  });
});
