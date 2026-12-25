import { test, expect, type Page } from "@playwright/test";
import { tris } from "./helpers/tris";

const row = { certificate_number: "UZ.SMT.01.0001", status_id: 3, startcertificate: 1767207600, deadlinecertificate: 1798657200, owner_name: "TEST MCHJ", organ_name: "SQA", tnved_kod: "3917210000" };
const ask = async (page: Page) => {
  const form = page.locator("form", { has: page.locator("[name=certificate]") });
  await form.getByLabel("Номер сертификата").fill(" UZ.SMT.01.0001 ");
  await form.getByLabel("ИНН или ПИНФЛ заявителя").fill("302 714 454");
  await form.getByLabel("Ответ с картинки").fill("7");
  await form.getByRole("button", { name: "Проверить сертификат" }).click();
};

for (const path of ["/ru", "/ru/verify"]) {
  test(`shows the certificate from the state register on ${path}`, async ({ page }) => {
    const sent = await tris(page, { status: 200, json: { data: [{ ...row, product_name: "Трубы" }, { ...row, product_name: "Фитинги" }] } });
    await page.goto(path);
    await ask(page);
    const answer = page.locator("main section", { hasText: "Сертификат № UZ.SMT.01.0001" }).last();
    for (const s of ["Действует", "01.01.2026", "31.12.2026", "TEST MCHJ", "Трубы", "Фитинги"]) await expect(answer).toContainText(s);
    expect(sent).toEqual([{ key: "k0", captcha: "7", certificate_number: "UZ.SMT.01.0001", inn_pinfl: "302714454" }]);
    expect(page.url()).toContain(path);
  });
}

test("says when the register has no such certificate", async ({ page }) => {
  await tris(page, { status: 404, json: { message: "x" } });
  await page.goto("/ru/verify");
  await ask(page);
  await expect(page.getByText("В реестре нет сертификата с такими данными")).toBeVisible();
});
