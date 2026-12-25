/**
 * Public checks of the national system TRIS: application status and the state register of certificates.
 * The visitor's browser asks TRIS itself and the visitor answers the sum in the picture,
 * so no number passes through our server and nothing is stored here.
 */
export const TRIS_STATUS_PAGE = "https://tris.uz/certificate-phase";
export const TRIS_REGISTER_PAGE = "https://tris.uz/register-certification";
const API = "https://api.tris.uz/v1";
const LANGUAGE: Record<string, string> = { uz: "oz", ru: "ru", en: "en", zh: "en" };

export type Check = { key: string; img: string };
export type Failure = { error: "codeError" | "innError" | "notFound" | "offline" };
export type Stage = { name: string; done: boolean; current: boolean };
export type Status = { stages: Stage[]; number: string };
export type Certificate = {
  number: string;
  state: "active" | "cancelled" | "rejected" | "changed" | "expired" | null;
  from: Date | null;
  until: Date | null;
  owner: string;
  body: string;
  products: { code: string; name: string }[];
};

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

/** The `data` list of an answer, or what went wrong. */
async function question(path: string, locale: string, body: Record<string, string>): Promise<unknown[] | Failure> {
  try {
    const res = await ask(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "Accept-Language": LANGUAGE[locale] ?? "oz" },
      body: JSON.stringify(body),
    });
    if (res.status >= 500 || res.status === 429) return { error: "offline" };
    const json = await res.json();
    if (!res.ok) return { error: json?.errors?.captcha ? "codeError" : json?.errors?.inn_pinfl ? "innError" : "notFound" };
    return Array.isArray(json?.data) && json.data.length ? json.data : { error: "notFound" };
  } catch {
    return { error: "offline" };
  }
}

const bare = (s: string) => s.replace(/\s/g, "");
const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** Stages from the answer of TRIS: names in the page language where it gives them, in Uzbek otherwise. */
export function readStages(data: unknown[], locale: string): Stage[] {
  const lang = locale === "zh" ? "en" : locale;
  return (data as Record<string, unknown>[]).flatMap((s) => {
    const name = text(s?.[`name_${lang}`]) || text(s?.name_uz);
    return name ? [{ name, done: !!s.is_completed, current: !!s.is_current }] : [];
  });
}

export async function askStatus(number: string, code: string, key: string, locale: string): Promise<Status | Failure> {
  const asked = bare(number);
  const data = await question("/view-certification-status", locale, { key, captcha: code, application_number: asked });
  if ("error" in data) return data;
  const stages = readStages(data, locale);
  return stages.length ? { stages, number: asked } : { error: "notFound" };
}

const STATE: Record<number, Certificate["state"]> = { 3: "active", 4: "cancelled", 5: "rejected", 6: "changed", 7: "expired" };
/** TRIS gives dates as seconds since 1970. */
const day = (v: unknown) => (Number(v) > 0 ? new Date(Number(v) * 1000) : null);

/** One certificate from the rows of the register: a row per product. */
export function readCertificate(data: unknown[]): Certificate | null {
  const rows = data as Record<string, unknown>[];
  const [first] = rows;
  if (!text(first?.certificate_number)) return null;
  return {
    number: text(first.certificate_number),
    state: STATE[Number(first.status_id)] ?? null,
    from: day(first.startcertificate),
    until: day(first.deadlinecertificate),
    owner: text(first.owner_name),
    body: text(first.organ_name),
    products: rows.map((r) => ({ code: text(r.tnved_kod), name: text(r.product_name) })).filter((p) => p.code || p.name),
  };
}

export async function askCertificate(number: string, inn: string, code: string, key: string, locale: string): Promise<Certificate | Failure> {
  const data = await question("/register-certificates/search", locale, { key, captcha: code, certificate_number: number.trim(), inn_pinfl: bare(inn) });
  return "error" in data ? data : (readCertificate(data) ?? { error: "notFound" });
}
