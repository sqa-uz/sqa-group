import { test, expect } from "@playwright/test";

test.describe("export globe", () => {
  test("shows the three markets, and a plate picks one", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/ru");
    const section = page.locator("#export");
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator(".globe-plate b")).toHaveText(["США", "Европа", "Китай"]);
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
    await expect.poll(bright).toBeGreaterThan(3000);
    const china = section.getByRole("button", { name: /Китай/ });
    await china.focus();
    await page.keyboard.press("Enter");
    await expect(china).toHaveAttribute("aria-pressed", "true");
    await expect(section.locator('[data-market="cn"]')).toHaveAttribute("data-active", "true");
    await page.keyboard.press("Enter");
    await expect(china).toHaveAttribute("aria-pressed", "false");
  });

  test("stands still under reduced motion and still answers", async ({ browser }) => {
    const page = await (await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 800 } })).newPage();
    await page.goto("/ru");
    const usa = page.locator('[data-mark="us"]');
    await usa.scrollIntoViewIfNeeded();
    const spot = () => usa.evaluate((el) => el.style.getPropertyValue("--x"));
    const first = await spot();
    await page.waitForTimeout(400);
    expect(await spot()).toBe(first);
    await usa.getByRole("button").click();
    await expect.poll(spot).not.toBe(first);
    await page.context().close();
  });

  test("the button opens the form with the export service chosen", async ({ page }) => {
    await page.goto("/ru");
    await page.locator("#export").getByRole("link", { name: "Узнать, какие документы нужны" }).click();
    await expect(page).toHaveURL(/\/ru\/apply\?service=export$/);
    await expect(page.locator('select[name="serviceType"]')).toHaveValue("export");
  });
});
