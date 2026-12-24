import { test, expect, type Page } from "@playwright/test";

/** Where a mark stands now, in globe radii from the middle. */
const spot = (page: Page, mark = "home") =>
  page.locator(`[data-mark="${mark}"]`).evaluate((el) => [Number(el.style.getPropertyValue("--x")), Number(el.style.getPropertyValue("--y"))]);
/** How far a mark goes in half a second. */
const drift = async (page: Page) => {
  const [x, y] = await spot(page);
  await page.waitForTimeout(500);
  const [x2, y2] = await spot(page);
  return Math.hypot(x2 - x, y2 - y);
};
const toGlobe = async (page: Page) => {
  await page.goto("/ru");
  const stage = page.locator(".globe-stage");
  await stage.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 200, behavior: "instant" }));
  return (await stage.boundingBox())!;
};

test.describe("export globe", () => {
  test("shows the three markets, and a plate brings one to the front", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await toGlobe(page);
    const section = page.locator("#export");
    await expect(section.locator(".globe-plate")).toHaveText(["США", "Европа", "Китай"]);
    // the canvas really holds land dots (WebGL pixels can be read only within a frame)
    const bright = () =>
      section.locator("canvas").first().evaluate(
        (canvas: HTMLCanvasElement) =>
          new Promise<number>((done) =>
            requestAnimationFrame(() => {
              const copy = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height }).getContext("2d")!;
              copy.drawImage(canvas, 0, 0);
              done(copy.getImageData(0, 0, canvas.width, canvas.height).data.filter((v, i) => i % 4 === 3 && v > 90).length);
            })
          )
      );
    await expect.poll(bright).toBeGreaterThan(8000);
    const europe = section.getByRole("button", { name: "Европа" });
    await europe.focus();
    await page.keyboard.press("Enter");
    await expect(europe).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => Math.abs((await spot(page, "eu"))[0] + 0.29)).toBeLessThan(0.02);
    await page.keyboard.press("Enter");
    await expect(europe).toHaveAttribute("aria-pressed", "false");
  });

  test("turns by itself, waits under a pointed plate and follows the mouse only while it is pressed", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const box = await toGlobe(page);
    await expect.poll(() => drift(page)).toBeGreaterThan(0.01);
    // the mouse passes over the globe without a button: the same slow turn
    await page.mouse.move(box.x + 500, box.y + 120);
    await page.mouse.move(box.x + 800, box.y + 160, { steps: 8 });
    expect(await drift(page)).toBeLessThan(0.05);
    const plate = (await page.locator('[data-mark="eu"] button').boundingBox())!;
    await page.mouse.move(plate.x + plate.width / 2, plate.y + plate.height / 2, { steps: 3 });
    await expect.poll(() => drift(page)).toBeLessThan(0.0005);
    await page.mouse.move(box.x + 500, box.y + 120);
    await expect.poll(() => drift(page)).toBeGreaterThan(0.01);
    await page.mouse.down();
    await expect.poll(() => drift(page)).toBeLessThan(0.0005);
    const [x, y] = await spot(page);
    await page.mouse.move(box.x + 700, box.y + 120, { steps: 8 });
    await page.mouse.up();
    const [x2, y2] = await spot(page);
    expect(Math.hypot(x2 - x, y2 - y)).toBeGreaterThan(0.2);
    await expect.poll(() => drift(page)).toBeGreaterThan(0.01);
  });

  test("stands still under reduced motion and still answers", async ({ browser }) => {
    const page = await (await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 800 } })).newPage();
    await page.goto("/ru");
    const usa = page.locator('[data-mark="us"]');
    await usa.scrollIntoViewIfNeeded();
    const [first] = await spot(page, "us");
    expect(await drift(page)).toBe(0);
    await usa.getByRole("button").click();
    await expect.poll(async () => (await spot(page, "us"))[0]).not.toBe(first);
    await page.context().close();
  });

  test("the button opens the form with the export service chosen", async ({ page }) => {
    await page.goto("/ru");
    await page.locator("#export").getByRole("link", { name: "Узнать, какие документы нужны" }).click();
    await expect(page).toHaveURL(/\/ru\/apply\?service=export$/);
    await expect(page.locator('select[name="serviceType"]')).toHaveValue("export");
  });
});
