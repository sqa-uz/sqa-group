import { test, expect, type Page } from "@playwright/test";

/** Where a mark stands now, in globe radii from the middle. */
const spot = (page: Page, mark = "eu") => page.locator(`[data-mark="${mark}"]`).evaluate((el) => `${el.style.getPropertyValue("--x")} ${el.style.getPropertyValue("--y")}`);

test.describe("export globe", () => {
  test("shows the three markets, and a plate turns the globe to one", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ru");
    const section = page.locator("#export");
    await section.scrollIntoViewIfNeeded();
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
    const rest = await spot(page);
    const china = section.getByRole("button", { name: "Китай" });
    await china.focus();
    await page.keyboard.press("Enter");
    await expect(china).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => spot(page)).not.toBe(rest);
    await page.keyboard.press("Enter");
    await expect(china).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => spot(page)).toBe(rest);
  });

  test("turns only while it is dragged", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ru");
    const stage = page.locator(".globe-stage");
    await stage.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 200, behavior: "instant" }));
    const box = (await stage.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 3];
    const rest = await spot(page);
    await page.mouse.move(x, y);
    await page.mouse.move(x + 200, y + 40, { steps: 5 });
    await page.waitForTimeout(1500);
    expect(await spot(page)).toBe(rest);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => spot(page)).not.toBe(rest);
    const left = await spot(page);
    await page.mouse.move(x - 200, y, { steps: 5 });
    await page.waitForTimeout(1500);
    expect(await spot(page)).toBe(left);
  });

  test("answers at once under reduced motion", async ({ browser }) => {
    const page = await (await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 800 } })).newPage();
    await page.goto("/ru");
    const usa = page.locator('[data-mark="us"]');
    await usa.scrollIntoViewIfNeeded();
    const first = await spot(page, "us");
    await usa.getByRole("button").click();
    await expect.poll(() => spot(page, "us")).not.toBe(first);
    await page.context().close();
  });

  test("the button opens the form with the export service chosen", async ({ page }) => {
    await page.goto("/ru");
    await page.locator("#export").getByRole("link", { name: "Узнать, какие документы нужны" }).click();
    await expect(page).toHaveURL(/\/ru\/apply\?service=export$/);
    await expect(page.locator('select[name="serviceType"]')).toHaveValue("export");
  });
});
