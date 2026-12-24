import { test, expect } from "@playwright/test";

test.describe("accreditation section", () => {
  test("old addresses lead to the merged pages in every language", async ({ page }) => {
    for (const [from, to] of [
      ["/uz/schemes", "/uz/accreditation/schemes"],
      ["/ru/certification-body", "/ru/accreditation/certification"],
      ["/en/laboratories", "/en/accreditation/laboratories"],
      ["/ru/laboratories/s-lab", "/ru/accreditation/laboratories#s-lab"],
      ["/zh/laboratories/sqa", "/zh/accreditation/laboratories#sqa"],
    ]) {
      const res = await page.goto(from);
      expect(res?.status(), from).toBe(200);
      expect(page.url()).toMatch(new RegExp(`${to}$`));
    }
  });

  test("the certification body page keeps scope, steps, impartiality and certificate", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ru/accreditation/certification");
    const main = page.locator("main");
    for (const name of ["Область аккредитации", "Этапы сертификации", "Гарантия беспристрастности"]) {
      await expect(main.getByRole("heading", { name })).toBeVisible();
    }
    await expect(main.locator('a[download][href="/documents/sqa-certification-body-scope.pdf"]')).toHaveCount(1);
    await expect(main.locator('a[href="/documents/sqa-certification-body-certificate.pdf"]').first()).toBeVisible();
    await expect(main.getByRole("navigation", { name: "Аккредитация" }).getByRole("link")).toHaveText(["Сертификация", "Лаборатории", "Схемы"]);
  });

  test("both laboratories offer their certificate and scope", async ({ page }) => {
    await page.goto("/uz/accreditation/laboratories");
    for (const [id, code, file] of [["sqa", "O'ZAK.SL.0162", "laboratory"], ["s-lab", "O'ZAK.SL.0437", "s-lab"]]) {
      const lab = page.locator(`section#${id}`);
      await expect(lab).toContainText(code);
      await expect(lab.locator(`a[href="/documents/sqa-${file}-certificate.pdf"]`).first()).toBeVisible();
      await expect(lab.locator(`a[download][href="/documents/sqa-${file}-scope.pdf"]`)).toBeVisible();
    }
  });
});
