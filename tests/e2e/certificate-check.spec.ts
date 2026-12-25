import { test, expect } from "@playwright/test";

test("copies the certificate number and opens the Single Window without it in the address", async ({ browser }) => {
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  await context.route("https://singlewindow.uz/**", (route) => route.fulfill({ contentType: "text/html", body: "ok" }));
  for (const path of ["/ru", "/ru/verify"]) {
    const page = await context.newPage();
    await page.goto(path);
    await page.getByLabel("Номер сертификата").fill(" UZ.SMT.01.0001 ");
    const [portal] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: "Проверить в «Едином окне»" }).click()]);
    await expect(portal).toHaveURL(/^https:\/\/singlewindow\.uz\/poiskCRP\/poiskCRP\.jsp\??$/);
    await page.bringToFront();
    await expect(page.getByText("Номер скопирован")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("UZ.SMT.01.0001");
    await page.close();
  }
  await context.close();
});
