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

test("the snow falls on the inner pages too and has its own pause", async ({ page }) => {
  await page.goto("/ru/about");
  await expect(page.getByTestId("festive-strip")).toHaveCount(year ? 1 : 0);
  await expect(page.getByTestId("snow")).toHaveCount(year ? 1 : 0);
  if (!year) return;
  const snow = () => page.getByTestId("snow").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const first = await snow();
  await page.waitForTimeout(400);
  expect(await snow()).not.toBe(first);
  await page.getByRole("button", { name: "Остановить снег" }).click();
  await page.waitForTimeout(100);
  const stopped = [await snow(), await shot(page)];
  await page.waitForTimeout(300);
  expect([await snow(), await shot(page)]).toEqual(stopped);
});

test("the ground of the product groups follows the chosen group", async ({ page }) => {
  await page.goto("/ru");
  await page.locator(".group-line").nth(3).scrollIntoViewIfNeeded();
  await page.waitForTimeout(500); // scrolling picks a group too
  await page.locator(".group-line").nth(2).evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
  await expect(page.locator('.material-stack .material-photo[data-on="true"]')).toHaveAttribute("src", /board/);
  await page.locator(".group-line").nth(4).evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
  await expect(page.locator('.material-stack .material-photo[data-on="true"]')).toHaveAttribute("src", /tile/);
});
