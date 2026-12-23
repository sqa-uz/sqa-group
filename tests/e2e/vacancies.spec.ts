import { expect, test, type Page } from "@playwright/test";
import { ensureE2eAdmin, prisma, removeE2eAdmin, signInAsE2eAdmin } from "./admin-test-helpers";

const TITLE = { uz: "E2E sinov muhandisi", ru: "E2E инженер-испытатель", en: "E2E test engineer" };
const SLUG = "e2e-test-engineer";
const PDF = { name: "Резюме Тест.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF") };

test.describe.configure({ mode: "serial" });
// a fresh address per run, so that repeated runs do not hit the form's rate limit
test.use({ extraHTTPHeaders: { "x-real-ip": `10.0.${Date.now() % 250}.${Math.floor(Math.random() * 250)}` } });

async function cleanUp() {
  await prisma.vacancyResponse.deleteMany({ where: { name: { startsWith: "E2E" } } });
  await prisma.vacancy.deleteMany({ where: { slug: { startsWith: SLUG } } });
}

test.beforeAll(async () => {
  await ensureE2eAdmin();
  await cleanUp();
});
test.afterAll(async () => {
  await cleanUp();
  await removeE2eAdmin();
  await prisma.$disconnect();
});

const save = (page: Page) => page.locator('main button[type="submit"]').click();

async function fillCandidate(page: Page, name: string) {
  const form = page.locator("#respond");
  await form.locator('input[name="name"]').fill(name);
  await form.locator('input[name="phone"]').fill("+998 90 000 00 00");
  await form.locator('textarea[name="message"]').fill("Три года в испытательной лаборатории.");
  await form.locator('input[name="consent"]').check();
  return form;
}

test("without open vacancies the page still takes a general CV", async ({ page }) => {
  await page.goto("/uz/vacancies");
  await expect(page.locator("h1")).toHaveText("Vakansiyalar");
  await expect(page.locator("#respond")).toBeVisible();
});

test("a vacancy is published only with all three languages", async ({ page }) => {
  await signInAsE2eAdmin(page);
  await page.goto("/admin/vacancies/new?lang=ru");
  await page.locator('input[name="uz_title"]').fill(TITLE.uz);
  await save(page);
  await expect(page.locator('main [role="alert"]')).toContainText("ru: Должность");
  await expect(page.locator('main [role="alert"]')).toContainText("uz: Обязанности");
  await expect(page.locator('input[name="uz_title"]')).toHaveValue(TITLE.uz);
  expect(await prisma.vacancy.count({ where: { slug: { startsWith: SLUG } } })).toBe(0);
});

test("the admin publishes a vacancy and it appears on the site", async ({ page }) => {
  await signInAsE2eAdmin(page);
  await page.goto("/admin/vacancies/new?lang=ru");
  for (const [locale, tab] of [["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]] as const) {
    await page.getByRole("tab", { name: tab }).click();
    await page.locator(`input[name="${locale}_title"]`).fill(TITLE[locale]);
    await page.locator(`textarea[name="${locale}_duties"]`).fill("• Duty one\n• Duty two");
    await page.locator(`textarea[name="${locale}_requirements"]`).fill("Requirement one");
    await page.locator(`textarea[name="${locale}_conditions"]`).fill("Condition one");
  }
  await page.locator('select[name="department"]').selectOption("slab");
  await page.locator('input[name="salaryFrom"]').fill("9 000 000");
  await page.locator('input[name="salaryTo"]').fill("5 000 000");
  await save(page);
  await expect(page.locator('main [role="alert"]')).toContainText("Проверьте зарплату");
  await page.locator('input[name="salaryTo"]').fill("12 000 000");
  await save(page);
  await page.waitForURL(/\/admin\/vacancies\?lang=ru$/);
  await expect(page.getByRole("row", { name: TITLE.ru })).toContainText("Опубликовано");

  await page.goto("/ru/vacancies");
  await page.getByRole("link", { name: TITLE.ru }).click();
  await expect(page).toHaveURL(new RegExp(`/ru/vacancies/${SLUG}$`));
  await expect(page.locator("h1")).toHaveText(TITLE.ru);
  await expect(page.locator("aside")).toContainText(/9.000.000 – 12.000.000 сум/);
  await expect(page.locator("article li", { hasText: "Duty one" })).toHaveText("Duty one");
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(data).toMatchObject({ "@type": "JobPosting", title: TITLE.ru, employmentType: "FULL_TIME", baseSalary: { currency: "UZS" } });
});

test("a candidate responds with a CV and only the admin can download it", async ({ page, browser }) => {
  await page.goto(`/ru/vacancies/${SLUG}`);
  const form = await fillCandidate(page, "E2E Кандидат");
  const file = form.locator('input[type="file"]');

  await file.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await expect(form.getByRole("alert")).toContainText("больше 5 МБ");
  await file.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ not a pdf") });
  await form.getByRole("button", { name: "Отправить" }).click();
  await expect(form.getByRole("alert")).toContainText("Этот файл не подходит");
  // nothing typed is lost after a refused file
  await expect(form.locator('input[name="name"]')).toHaveValue("E2E Кандидат");
  await file.setInputFiles(PDF);
  await form.getByRole("button", { name: "Отправить" }).click();
  await expect(form.getByRole("status")).toContainText("Отклик получен");

  const saved = await prisma.vacancyResponse.findFirstOrThrow({ where: { name: "E2E Кандидат" }, include: { resume: true } });
  expect(saved.vacancyTitle).toBe(TITLE.uz);
  expect(saved.resume?.name).toBe(PDF.name);

  const path = `/admin/vacancies/responses/${saved.id}/resume`;
  const stranger = await browser.newContext();
  expect((await stranger.request.get(path, { maxRedirects: 0 })).status()).toBe(307);
  const forged = await stranger.request.get(path, { maxRedirects: 0, headers: { cookie: "authjs.session-token=forged" } });
  expect(forged.status()).toBe(401);
  await stranger.close();

  await signInAsE2eAdmin(page);
  await page.goto("/admin/vacancies/responses?lang=ru");
  const card = page.locator("article", { hasText: "E2E Кандидат" });
  await expect(card).toContainText(TITLE.ru);
  await expect(card.getByRole("link", { name: "Скачать резюме" })).toHaveAttribute("href", path);
  const downloaded = await page.request.get(path);
  expect(downloaded.headers()["content-disposition"]).toContain(`attachment; filename="resume.pdf"; filename*=UTF-8''${encodeURIComponent(PDF.name)}`);
  expect((await downloaded.body()).equals(PDF.buffer)).toBe(true);
  await card.getByRole("button", { name: "Отметить обработанным" }).click();
  await expect(card).toContainText("Обработан");
});

test("a closed vacancy leaves the list and refuses a form opened earlier", async ({ page, context }) => {
  await page.goto(`/uz/vacancies/${SLUG}`);
  const form = await fillCandidate(page, "E2E Kechikkan");

  const admin = await context.newPage();
  await signInAsE2eAdmin(admin);
  const vacancy = await prisma.vacancy.findUniqueOrThrow({ where: { slug: SLUG } });
  await admin.goto(`/admin/vacancies/${vacancy.id}?lang=ru`);
  await admin.locator('input[name="closesAt"]').fill("2026-01-15");
  await save(admin);
  await admin.waitForURL(/\/admin\/vacancies\?lang=ru$/);
  await expect(admin.getByRole("row", { name: TITLE.ru })).toContainText("Срок истек");

  await form.getByRole("button", { name: "Yuborish" }).click();
  await expect(form.getByRole("alert")).toContainText("qabul yopilgan");
  expect(await prisma.vacancyResponse.count({ where: { name: "E2E Kechikkan" } })).toBe(0);

  await page.goto("/uz/vacancies");
  await expect(page.getByRole("link", { name: TITLE.uz })).toHaveCount(0);
  await page.goto(`/uz/vacancies/${SLUG}`);
  await expect(page.locator("article").getByRole("status")).toContainText("qabul yopilgan");
  await expect(page.locator("#respond form")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("deleting a vacancy keeps its responses; deleting a response removes the CV", async ({ page }) => {
  await signInAsE2eAdmin(page);
  await page.goto("/admin/vacancies?lang=ru");
  const row = page.getByRole("row", { name: TITLE.ru });
  page.once("dialog", (dialog) => dialog.dismiss());
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Удалить" }).click();
  await expect(row).toHaveCount(0);

  await page.goto("/admin/vacancies/responses?lang=ru");
  const card = page.locator("article", { hasText: "E2E Кандидат" });
  await expect(card).toContainText(TITLE.uz);
  const { id } = await prisma.vacancyResponse.findFirstOrThrow({ where: { name: "E2E Кандидат" } });
  await card.getByRole("button", { name: "Удалить" }).click();
  await expect(card).toHaveCount(0);
  expect(await prisma.vacancyResume.count({ where: { responseId: id } })).toBe(0);
});
