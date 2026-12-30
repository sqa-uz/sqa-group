import { test, expect } from "@playwright/test";

for (const [name, width, height] of [["wide", 1280, 800], ["short", 1366, 650], ["phone", 390, 844]] as const) {
  test(`scrolling opens the certification steps one by one (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/ru");
    const track = page.locator(".steps-block");
    await track.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.6, behavior: "instant" }));
    const open = page.locator('#steps button[aria-expanded="true"]');
    await expect(open).toHaveText("Заявка");
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) {
      await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
      await page.waitForTimeout(40);
      const now = await open.innerText();
      if (seen.at(-1) !== now) seen.push(now);
    }
    expect(seen).toEqual(["Заявка", "Анализ заявки", "Образцы и испытания", "Оценка производства", "Сертификат", "Периодическая оценка"]);
    await expect(page.locator("#steps .steps-mark")).toHaveAttribute("data-in", "true");
    await page.locator("#steps button", { hasText: "Анализ заявки" }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(300); // scrolling opens steps too: click only once it has stopped
    await page.locator("#steps button", { hasText: "Анализ заявки" }).click();
    await expect(open).toHaveText("Анализ заявки");
  });
}

test("a product group opens the scope search", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/ru");
  const groups = page.locator("#groups");
  await expect(groups.locator(".group-line")).toHaveCount(12);
  await groups.getByRole("link", { name: "Мебель" }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300); // scrolling picks groups too: point only once it has stopped
  await page.mouse.move(5, 300);
  await groups.getByRole("link", { name: "Мебель" }).hover();
  await expect(groups.getByText("Мебель, в том числе для учебных заведений")).toBeVisible();
  await groups.getByRole("link", { name: "Мебель" }).click();
  await expect(page).toHaveURL(/what-we-certify\?q=/);
});

for (const [name, width, height] of [["wide", 1280, 800], ["short", 1366, 650], ["phone", 390, 844]] as const) {
  test(`scrolling goes through all product groups (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/ru");
    const groups = page.locator("#groups");
    // a pointer resting over the list must not fight the scrolling
    await page.mouse.move(120, height / 2);
    await groups.locator("ul").evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.65, behavior: "instant" }));
    const seen: number[] = [];
    for (let i = 0; i < 90; i++) {
      const now = await groups.locator(".group-line").evaluateAll((all) => all.flatMap((el, k) => (el.getAttribute("data-on") === "true" ? [k] : [])));
      expect(now).toHaveLength(1);
      if (seen.at(-1) !== now[0]) seen.push(now[0]);
      if (now[0] === 11) break;
      await page.evaluate(() => window.scrollBy({ top: 20, behavior: "instant" }));
      await page.waitForTimeout(50);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    await expect(groups.locator(".group-line").last()).toBeInViewport({ ratio: 1 });
    await expect(groups.locator(".group-line").last()).toBeInViewport({ ratio: 1 });
    if (width >= 1024) expect((await groups.locator(".group-icon").boundingBox())!.y).toBeGreaterThan(104);
  });
}

test("the page never stops at the steps or the groups", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 801 });
  await page.goto("/ru");
  for (const id of ["#steps", "#groups"]) {
    const box = (await page.locator(id).boundingBox())!;
    expect(box.height).toBeLessThan(1000);
    const heading = page.locator(`${id} h2`);
    await page.locator(id).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 300, behavior: "instant" }));
    const before = (await heading.boundingBox())!.y;
    await page.evaluate(() => window.scrollBy({ top: 250, behavior: "instant" }));
    expect(Math.round(before - (await heading.boundingBox())!.y)).toBe(250);
  }
});
