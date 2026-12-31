import { test, expect, type Page } from "@playwright/test";
import { newYear } from "../../src/lib/newYear";

const year = newYear(new Date());
const shot = (page: Page) => page.getByTestId("snow").evaluate((c: HTMLCanvasElement) => c.toDataURL());

test("the New Year snow follows the calendar and pauses with the footage", async ({ page }) => {
  await page.goto("/ru");
  await expect(page.getByTestId("winter")).toHaveCount(year ? 1 : 0);
  if (!year) return;
  await expect(page.getByText(`С Новым ${year} годом!`)).toBeVisible();
  await page.waitForTimeout(1500);
  const first = await shot(page);
  await page.waitForTimeout(300);
  expect((await shot(page)) === first).toBe(false);
  await page.locator(".hero-pause").click();
  await page.waitForTimeout(100);
  const stopped = await shot(page);
  await page.waitForTimeout(300);
  expect((await shot(page)) === stopped).toBe(true);
});

test("under reduced motion there is no falling snow", async ({ page }) => {
  test.skip(!year, "out of season");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ru");
  await expect(page.getByTestId("winter")).toBeVisible();
  await expect(page.getByTestId("snow")).toBeHidden();
});

test("the snow falls on the inner pages too and has its own pause", async ({ page }) => {
  await page.goto("/ru/about");
  await expect(page.getByTestId("festive-strip")).toHaveCount(year ? 1 : 0);
  await expect(page.getByTestId("snow")).toHaveCount(year ? 1 : 0);
  if (!year) return;
  const snow = () => page.getByTestId("snow").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.waitForTimeout(1500);
  const first = await snow();
  await page.waitForTimeout(400);
  expect((await snow()) === first).toBe(false);
  await page.getByRole("button", { name: "Остановить снег" }).click();
  await expect(page.getByTestId("snow")).toHaveCSS("opacity", "0");
  const stopped = await snow();
  await page.waitForTimeout(300);
  expect((await snow()) === stopped).toBe(true);
});

test("the snow covers the whole window at any place of the page and lets clicks through", async ({ page }) => {
  test.skip(!year, "out of season");
  await page.goto("/ru");
  for (const at of [0, 2500, 5000]) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), at);
    const box = await page.getByTestId("snow").boundingBox();
    expect(box).toMatchObject({ x: 0, y: 0, height: page.viewportSize()!.height });
  }
  await expect(page.getByTestId("snow")).toHaveCSS("pointer-events", "none");
});
