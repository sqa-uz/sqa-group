import { test, expect } from "@playwright/test";
import { newYear } from "../../src/lib/newYear";

const year = newYear(new Date());

test("New Year decorations follow the calendar and pause with the footage", async ({ page }) => {
  await page.goto("/ru");
  await expect(page.getByTestId("snow")).toHaveCount(year ? 1 : 0);
  await expect(page.getByTestId("snowdrift")).toHaveCount(year ? 1 : 0);
  if (!year) return;
  await expect(page.getByText(`С Новым ${year} годом!`)).toBeVisible();
  const shot = () => page.getByTestId("snow").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const first = await shot();
  await page.waitForTimeout(300);
  expect(await shot()).not.toBe(first);
  await page.locator(".hero-pause").click();
  await page.waitForTimeout(100);
  const stopped = await shot();
  await page.waitForTimeout(300);
  expect(await shot()).toBe(stopped);
});

test("snow stands still under reduced motion", async ({ page }) => {
  test.skip(!year, "out of season");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru");
  const shot = () => page.getByTestId("snow").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.waitForTimeout(500);
  const first = await shot();
  await page.waitForTimeout(300);
  expect(await shot()).toBe(first);
});
