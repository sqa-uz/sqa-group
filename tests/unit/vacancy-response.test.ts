import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  aggregate: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  findUnique: vi.fn(),
  send: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    vacancy: { findUnique: mocks.findUnique },
    vacancyResponse: { count: mocks.count, create: mocks.create },
    vacancyResume: { aggregate: mocks.aggregate },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: vi.fn().mockResolvedValue(true) }));
vi.mock("@/lib/logger", () => ({ logError: vi.fn(), logInfo: vi.fn(), logWarn: vi.fn() }));
vi.mock("@/lib/mail", () => ({ sendCompanyEmail: mocks.send }));

import { submitVacancyResponse } from "../../src/lib/vacancyResponses";
import { MAX_RESUME_STORAGE } from "../../src/lib/vacancies";

const pdf = () => new File(["%PDF-1.4 secret CV text"], "Резюме.pdf", { type: "application/pdf" });

function form(values: Record<string, string | File> = {}) {
  const data = new FormData();
  const all = { name: "Test Nomzod", phone: "+998 90 000 00 00", message: "Private story", consent: "on", locale: "ru", ...values };
  for (const [key, value] of Object.entries(all)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.aggregate.mockResolvedValue({ _sum: { size: null } });
  mocks.count.mockResolvedValue(0);
  mocks.create.mockResolvedValue({ id: "r1" });
  mocks.findUnique.mockResolvedValue({ slug: "x", published: true, closesAt: null, translations: [{ title: "Laborant" }] });
  mocks.send.mockResolvedValue({ sent: true, skipped: false });
});

describe("response to a vacancy", () => {
  it("stores the CV with the time of consent and keeps both the CV and the story out of the email", async () => {
    expect(await submitVacancyResponse(undefined, form({ vacancyId: "v1", resume: pdf() }))).toEqual({ ok: true });
    const { data } = mocks.create.mock.calls[0][0];
    expect(data).toMatchObject({ vacancyId: "v1", vacancyTitle: "Laborant", locale: "ru" });
    expect(data.consentAt).toBeInstanceOf(Date);
    expect(data.resume.create).toMatchObject({ name: "Резюме.pdf", mime: "application/pdf" });

    const mail = mocks.send.mock.calls[0][0];
    expect(mail.subject).toContain("Laborant");
    expect(mail.attachments).toBeUndefined();
    expect(JSON.stringify(mail)).not.toMatch(/Private story|secret CV/);
  });

  it("is kept when the notification email fails", async () => {
    mocks.send.mockRejectedValue(new Error("SMTP unavailable"));
    expect(await submitVacancyResponse(undefined, form())).toEqual({ ok: true });
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(mocks.create.mock.calls[0][0].data).toMatchObject({ vacancyId: null, vacancyTitle: null });
  });

  it.each([
    ["no consent", { consent: "" }, "consent"],
    ["no name", { name: " " }, "validation"],
    ["a phone that cannot be called", { phone: "123" }, "validation"],
    ["neither a story nor a CV", { message: "" }, "validation"],
    ["a program renamed to .pdf", { resume: new File(["MZ"], "cv.pdf") }, "file-type"],
    ["a file over 5 MB", { resume: new File([new Uint8Array(5 * 1024 * 1024 + 1)], "cv.pdf") }, "file-size"],
  ])("is refused with %s", async (_, values, error) => {
    expect(await submitVacancyResponse(undefined, form(values as Record<string, string | File>))).toEqual({ error });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("is refused for a closed, hidden or deleted vacancy", async () => {
    for (const vacancy of [
      { slug: "x", published: true, closesAt: new Date(Date.now() - 1000), translations: [] },
      { slug: "x", published: false, closesAt: null, translations: [] },
      null,
    ]) {
      mocks.findUnique.mockResolvedValue(vacancy);
      expect(await submitVacancyResponse(undefined, form({ vacancyId: "v1" }))).toEqual({ error: "closed" });
    }
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("stops a flood before it fills the disk, but still takes a response without a file", async () => {
    mocks.aggregate.mockResolvedValue({ _sum: { size: MAX_RESUME_STORAGE } });
    expect(await submitVacancyResponse(undefined, form({ resume: pdf() }))).toEqual({ error: "rate-limit" });
    expect(await submitVacancyResponse(undefined, form())).toEqual({ ok: true });
    mocks.count.mockResolvedValue(50);
    expect(await submitVacancyResponse(undefined, form())).toEqual({ error: "rate-limit" });
  });

  it("tells a robot that filled the hidden field that all is well, and stores nothing", async () => {
    expect(await submitVacancyResponse(undefined, form({ website: "spam" }))).toEqual({ ok: true });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
