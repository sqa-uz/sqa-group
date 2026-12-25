import { test, expect, type Page } from "@playwright/test";

const PICTURE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
/** Stands in for TRIS: the tests never call the state system. */
async function tris(page: Page, answer: { status: number; json: unknown }) {
  const sent: unknown[] = [];
  const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
  await page.route("https://api.tris.uz/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (req.url().endsWith("/captcha/api/math")) return route.fulfill({ headers, json: { key: `k${sent.length}`, img: PICTURE } });
    sent.push(req.postDataJSON());
    return route.fulfill({ status: answer.status, headers, json: answer.json });
  });
  return sent;
}
const fill = async (page: Page) => {
  await page.getByLabel("Номер заявки").fill("3000 0000 0202 6000 0001");
  await page.getByLabel("Ответ с картинки").fill("7");
  await page.getByRole("button", { name: "Показать статус" }).click();
};

test("shows the stages TRIS gives and marks the current one", async ({ page }) => {
  const sent = await tris(page, { status: 200, json: { data: [
    { name_uz: "Ariza tahlili", is_completed: true, is_current: false },
    { name_uz: "Sinov", name_ru: "Испытания", is_completed: false, is_current: true },
    { name_uz: "Sertifikat", is_completed: false, is_current: false },
  ] } });
  await page.goto("/ru/status");
  await fill(page);
  await expect(page.locator('[aria-current="step"]')).toContainText("Испытания");
  await expect(page.locator("main ol li")).toHaveCount(3);
  expect(sent).toEqual([{ key: "k0", captcha: "7", application_number: "30000000020260000001" }]);
  await expect(page.getByLabel("Ответ с картинки")).toHaveValue("");
});

test("says what went wrong", async ({ page }) => {
  await tris(page, { status: 422, json: { message: "x", errors: { captcha: ["x"] } } });
  await page.goto("/ru/status");
  await fill(page);
  await expect(page.getByText("Ответ с картинки неверный")).toBeVisible();
});

test("without TRIS it points to the official page and the phone", async ({ page }) => {
  await page.route("https://api.tris.uz/**", (route) => route.abort());
  await page.goto("/ru/status");
  await expect(page.getByText("ТРИС сейчас не отвечает")).toBeVisible();
  await expect(page.getByRole("link", { name: "Проверить на сайте ТРИС" })).toHaveAttribute("href", "https://tris.uz/certificate-phase");
});

test("the home page asks TRIS only when the visitor turns to the form", async ({ page }) => {
  let asked = 0;
  page.on("request", (r) => r.url().startsWith("https://api.tris.uz/") && asked++);
  await tris(page, { status: 200, json: { data: [{ name_uz: "Sinov", is_completed: false, is_current: true }] } });
  await page.goto("/ru");
  await expect(page.locator("#status").getByLabel("Номер заявки")).toBeVisible();
  expect(asked).toBe(0);
  await fill(page);
  await expect(page.locator('#status [aria-current="step"]')).toContainText("Sinov");
});
