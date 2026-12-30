import { test, expect } from "@playwright/test";
import { newYear } from "../../src/lib/newYear";

const year = newYear(new Date());

test("the press tests the bauble up to the number of the year, once by itself and again on request", async ({ page }) => {
  await page.goto("/ru");
  const box = page.locator("#new-year");
  await expect(box).toHaveCount(year ? 1 : 0);
  if (!year) return;
  await page.getByRole("link", { name: `С Новым ${year} годом!` }).click();
  await expect(box.locator(".steps-mark")).toHaveAttribute("data-in", "true", { timeout: 15000 });
  await expect(box.getByTestId("load")).toHaveText(String(year));
  await box.getByRole("button", { name: "Испытать ещё раз" }).click();
  await expect(box.locator(".steps-mark")).toHaveAttribute("data-in", "false");
  await expect(box.locator(".steps-mark")).toHaveAttribute("data-in", "true", { timeout: 15000 });
});

test("under reduced motion the test waits for the button and shows the result at once", async ({ page }) => {
  test.skip(!year, "out of season");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru");
  const box = page.locator("#new-year");
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator(".steps-mark")).toHaveAttribute("data-in", "false");
  await box.getByRole("button", { name: "Испытать шар" }).click();
  await expect(box.getByTestId("load")).toHaveText(String(year));
  await expect(box.locator(".steps-mark")).toHaveAttribute("data-in", "true");
});
