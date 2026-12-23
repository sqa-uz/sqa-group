import { expect, test, type Page } from "@playwright/test";
import { ensureE2eAdmin, prisma, removeE2eAdmin, signInAsE2eAdmin } from "./admin-test-helpers";

const SLUG = "e2e-chinese-fallback";
const fields = { duties: "Duty", requirements: "Requirement" };

test.describe.configure({ mode: "serial" });
// a fresh address per run, so that repeated runs do not hit the form's rate limit
test.use({ extraHTTPHeaders: { "x-real-ip": `10.1.${Date.now() % 250}.${Math.floor(Math.random() * 250)}` } });

async function cleanUp() {
  await prisma.lead.deleteMany({ where: { name: { startsWith: "E2E" } } });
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

test("the switcher opens the same page in Chinese", async ({ page }) => {
  await page.goto("/uz/team");
  await page.getByRole("button", { name: "中文" }).click();
  await expect(page).toHaveURL(/\/zh\/team$/);
  await expect(page.locator("h1")).toHaveText("我们的团队");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
  await expect(page.locator('link[rel="alternate"][hreflang="zh"]')).toHaveAttribute("href", "https://www.sqa.uz/zh/team");
});

test("products are found by their Chinese names, the legal name stays on the card", async ({ page }) => {
  await page.goto("/zh");
  await page.locator("#home-scope-q").fill("瓷砖");
  await expect(page.locator(".check-row").first()).toContainText("陶瓷砖");

  await page.goto(`/zh/what-we-certify?q=${encodeURIComponent("塑料水管")}`);
  const card = page.locator("main li.card").first();
  await expect(card.locator("h3")).toContainText("热塑性塑料压力管");
  await expect(card).toContainText("Трубы напорные из термопластов");
});

test("the search waits until the input method has composed a word", async ({ page }) => {
  await page.goto("/zh/what-we-certify");
  await page.locator("#scope-q").focus();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.imeSetComposition", { text: "cizhuan", selectionStart: 7, selectionEnd: 7 });
  await expect(page.locator("#scope-q")).toHaveValue("cizhuan");
  await expect(page.locator("main li.card")).toHaveCount(188);
  await cdp.send("Input.insertText", { text: "瓷砖" });
  await expect(page.locator("main li.card")).toHaveCount(4);
});

test("content without a Chinese text is shown in English, a half-filled one is refused", async ({ page }) => {
  await signInAsE2eAdmin(page);
  await page.goto("/admin/vacancies/new?lang=ru");
  for (const [locale, tab] of [["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]] as const) {
    await page.getByRole("tab", { name: tab }).click();
    await page.locator(`input[name="${locale}_title"]`).fill(locale === "en" ? "E2E Chinese fallback" : `E2E ${locale}`);
    for (const [name, text] of Object.entries(fields)) await page.locator(`textarea[name="${locale}_${name}"]`).fill(text);
  }
  await save(page);
  await page.waitForURL(/\/admin\/vacancies\?lang=ru$/);

  await page.goto(`/zh/vacancies/${SLUG}`);
  await expect(page.locator("h1")).toHaveText("E2E Chinese fallback");
  await expect(page.locator("article")).toContainText("任职要求");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.sqa.uz/en/vacancies/${SLUG}`);

  const { id } = await prisma.vacancy.findUniqueOrThrow({ where: { slug: SLUG } });
  await page.goto(`/admin/vacancies/${id}?lang=ru`);
  await page.getByRole("tab", { name: "中文" }).click();
  await expect(page.locator("main")).toContainText("на китайской странице будет английский текст");
  await page.locator('input[name="zh_title"]').fill("测试职位");
  await save(page);
  await expect(page.locator('main [role="alert"]')).toContainText("zh: Обязанности");
  // the refused form comes back with what was typed, on the first tab
  await page.getByRole("tab", { name: "中文" }).click();
  await expect(page.locator('input[name="zh_title"]')).toHaveValue("测试职位");
  for (const [name, text] of [["duties", "职责"], ["requirements", "要求"]]) await page.locator(`textarea[name="zh_${name}"]`).fill(text);
  await save(page);
  await page.waitForURL(/\/admin\/vacancies\?lang=ru$/);

  await page.goto(`/zh/vacancies/${SLUG}`);
  await expect(page.locator("h1")).toHaveText("测试职位");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.sqa.uz/zh/vacancies/${SLUG}`);
});

test("a request from the Chinese page is accepted with its language", async ({ page }) => {
  await page.goto("/zh/apply");
  const form = page.locator("form", { has: page.locator('input[name="serviceType"], select[name="serviceType"]') });
  await form.locator('input[name="name"]').fill("E2E 王伟");
  await form.locator('input[name="phone"]').fill("+86 138 0000 0000");
  await form.locator('textarea[name="message"]').fill("瓷砖，HS 6907，需要认证。");
  await form.locator('input[name="consent"]').check();
  await form.locator('button[type="submit"]').click();
  await expect(page.getByText("您的申请已收到")).toBeVisible();
  const lead = await prisma.lead.findFirstOrThrow({ where: { name: "E2E 王伟" } });
  expect(lead).toMatchObject({ locale: "zh", message: "瓷砖，HS 6907，需要认证。" });
});
