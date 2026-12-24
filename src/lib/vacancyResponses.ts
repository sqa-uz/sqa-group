"use server";

import { revalidatePath } from "next/cache";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { logError, logWarn } from "@/lib/logger";
import { sendCompanyEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { detectResume, resumeFileName } from "@/lib/resume";
import { SITE_URL } from "@/lib/seo";
import { isVacancyOpen, MAX_RESUME_BYTES, MAX_RESUME_STORAGE } from "@/lib/vacancies";

export type ResponseError = "validation" | "consent" | "file-type" | "file-size" | "rate-limit" | "closed" | "failed";
export type ResponseState = { ok?: boolean; error?: ResponseError };

const MAX_RESPONSES_PER_DAY = 50;

/** Public response to a vacancy, or a general CV when no vacancy is given. */
export async function submitVacancyResponse(
  _prev: ResponseState | undefined,
  formData: FormData
): Promise<ResponseState> {
  // Honeypot: real users never fill this hidden field
  if (String(formData.get("website") ?? "") !== "") return { ok: true };
  if (!(await checkRateLimit("vacancy-form"))) return { error: "rate-limit" };

  const field = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);
  const name = field("name", 200);
  const phone = field("phone", 50);
  const email = field("email", 200);
  const message = field("message", 4000);
  const vacancyId = field("vacancyId", 40);
  const rawLocale = field("locale", 5);
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const file = formData.get("resume");
  const hasFile = file instanceof File && file.size > 0;

  if (!name || phone.replace(/\D/g, "").length < 7 || (!message && !hasFile)) return { error: "validation" };
  // Consent to personal data processing is required (Law ZRU-547); never trust the browser alone.
  if (formData.get("consent") !== "on") return { error: "consent" };

  let resume: { name: string; mime: string; size: number; data: Uint8Array<ArrayBuffer> } | undefined;
  if (hasFile) {
    if (file.size > MAX_RESUME_BYTES) return { error: "file-size" };
    const data = new Uint8Array(await file.arrayBuffer());
    const type = detectResume(Buffer.from(data.buffer));
    if (!type) return { error: "file-type" };
    resume = { name: resumeFileName(file.name, type.ext), mime: type.mime, size: data.length, data };
  }

  let title: string | null = null;
  try {
    if (vacancyId) {
      const vacancy = await prisma.vacancy.findUnique({
        where: { id: vacancyId },
        include: { translations: { where: { locale: "uz" } } },
      });
      if (!vacancy || !isVacancyOpen(vacancy)) return { error: "closed" };
      title = vacancy.translations[0]?.title ?? vacancy.slug;
    }

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [today, stored] = await Promise.all([
      prisma.vacancyResponse.count({ where: { createdAt: { gte: dayAgo } } }),
      prisma.vacancyResume.aggregate({ _sum: { size: true } }),
    ]);
    const storedBytes = stored._sum.size ?? 0;
    if (today >= MAX_RESPONSES_PER_DAY || (resume && storedBytes + resume.size > MAX_RESUME_STORAGE)) {
      logWarn("vacancy.response_limit", { today, stored_bytes: storedBytes });
      return { error: "rate-limit" };
    }

    await prisma.vacancyResponse.create({
      data: {
        vacancyId: vacancyId || null,
        vacancyTitle: title,
        name,
        phone,
        email: email || null,
        message: message || null,
        locale,
        consentAt: new Date(),
        ...(resume ? { resume: { create: resume } } : {}),
      },
    });
  } catch (error) {
    logError("vacancy.response_failed", error, { has_file: hasFile });
    return { error: "failed" };
  }

  try {
    await notifyCompany({ title, name, phone, hasFile });
  } catch (error) {
    // The response is already in the admin panel; a mail failure must not reach the candidate.
    logError("vacancy.email_failed", error);
  }

  revalidatePath("/admin/vacancies", "layout");
  return { ok: true };
}

/** The CV and the message stay on our server: mail passes through services abroad. */
async function notifyCompany({ title, name, phone, hasFile }: { title: string | null; name: string; phone: string; hasFile: boolean }) {
  const rows: [string, string][] = [
    ["Vakansiya", title ?? "Umumiy rezyume"],
    ["F.I.Sh.", name],
    ["Telefon", phone],
    ["Rezyume fayli", hasFile ? "Bor" : "Yo'q"],
  ];
  const link = `${SITE_URL}/admin/vacancies/responses`;
  const mail = await sendCompanyEmail({
    subject: `Vakansiyaga yangi ariza: ${title ?? "umumiy rezyume"} - ${name}`,
    text: [
      "Sayt orqali ish izlovchidan yangi ariza keldi.",
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      `Rezyume va xabar admin panelda: ${link}`,
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.55;color:#1f2937">
        <h2 style="margin:0 0 12px;color:#1a2158">Sayt orqali ish izlovchidan yangi ariza keldi</h2>
        <table style="border-collapse:collapse;width:100%;max-width:680px"><tbody>
          ${rows
            .map(
              ([label, value]) =>
                `<tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:700">${label}</td><td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(value)}</td></tr>`
            )
            .join("")}
        </tbody></table>
        <p style="margin:18px 0 0">Rezyume va xabar admin panelda: <a href="${link}">${link}</a></p>
      </div>`,
  });
  if (mail.skipped) logWarn("vacancy.email_skipped");
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
