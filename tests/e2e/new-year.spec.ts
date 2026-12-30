import { test, expect, type Page } from "@playwright/test";
import { newYear } from "../../src/lib/newYear";

const year = newYear(new Date());
const shot = (page: Page) => page.getByTestId("winter").evaluate((c: HTMLCanvasElement) => c.toDataURL());

test("the New Year snow follows the calendar and pauses with the footage", async ({ page }) => {
  await page.goto("/ru");
  await expect(page.getByTestId("winter")).toHaveCount(year ? 1 : 0);
  if (!year) return;
  await expect(page.getByText(`С Новым ${year} годом!`)).toBeVisible();
  await page.waitForTimeout(1500);
  const first = await shot(page);
  await page.waitForTimeout(300);
  expect(await shot(page)).not.toBe(first);
  await page.locator(".hero-pause").click();
  await page.waitForTimeout(100);
  const stopped = await shot(page);
  await page.waitForTimeout(300);
  expect(await shot(page)).toBe(stopped);
});

test("the snow stands still under reduced motion", async ({ page }) => {
  test.skip(!year, "out of season");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru");
  await page.waitForTimeout(2000);
  const first = await shot(page);
  await page.waitForTimeout(300);
  expect(await shot(page)).toBe(first);
});
