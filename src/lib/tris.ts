/**
 * Public status check of the national system TRIS, the one behind https://tris.uz/certificate-phase.
 * The visitor's browser asks TRIS itself and the visitor answers the check in the picture,
 * so no number passes through our server and nothing is stored here.
 */
export const TRIS_PAGE = "https://tris.uz/certificate-phase";
const API = "https://api.tris.uz/v1";
const LANGUAGE: Record<string, string> = { uz: "oz", ru: "ru", en: "en", zh: "en" };

export type Check = { key: string; img: string };
export type Stage = { name: string; done: boolean; current: boolean };
export type Answer = { stages: Stage[] } | { error: "codeError" | "notFound" | "offline" };

const ask = (path: string, init?: RequestInit) => fetch(API + path, { ...init, signal: AbortSignal.timeout(15000) });

/** The picture with a small sum and its key; null while TRIS does not answer. */
export async function loadCheck(): Promise<Check | null> {
  try {
    const { key, img } = await (await ask("/captcha/api/math")).json();
    return typeof key === "string" && /^data:image\//.test(img) ? { key, img } : null;
  } catch {
    return null;
  }
}

/** Stages from the answer of TRIS: names in the page language where it gives them, in Uzbek otherwise. */
export function readStages(data: unknown, locale: string): Stage[] {
  if (!Array.isArray(data)) return [];
  const lang = locale === "zh" ? "en" : locale;
  return data.flatMap((s) => {
    const name = s?.[`name_${lang}`] || s?.name_uz;
    return typeof name === "string" ? [{ name, done: !!s.is_completed, current: !!s.is_current }] : [];
  });
}

export async function askStatus(number: string, code: string, key: string, locale: string): Promise<Answer> {
  try {
    const res = await ask("/view-certification-status", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "Accept-Language": LANGUAGE[locale] ?? "oz" },
      body: JSON.stringify({ key, captcha: code, application_number: number }),
    });
    if (res.status >= 500 || res.status === 429) return { error: "offline" };
    const body = await res.json();
    if (!res.ok) return { error: body?.errors?.captcha ? "codeError" : "notFound" };
    const stages = readStages(body?.data, locale);
    return stages.length ? { stages } : { error: "notFound" };
  } catch {
    return { error: "offline" };
  }
}
