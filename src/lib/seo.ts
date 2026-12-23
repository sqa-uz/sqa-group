import type { Metadata } from "next";
import { locales } from "@/i18n/routing";

/** The one public origin. sqa.uz redirects here (nginx), so every canonical URL points at it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.sqa.uz").replace(/\/$/, "");

const OG_LOCALE: Record<string, string> = { uz: "uz_UZ", ru: "ru_RU", en: "en_US", zh: "zh_CN" };

/** Absolute URL of a locale-relative path ("" = home). */
export function localeUrl(locale: string, path = ""): string {
  return `${SITE_URL}/${locale}${path}`;
}

/** hreflang map for one page: the same path in every locale, plus x-default (Uzbek). */
export function languageAlternates(path = ""): Record<string, string> {
  const map: Record<string, string> = Object.fromEntries(locales.map((l) => [l, localeUrl(l, path)]));
  map["x-default"] = localeUrl("uz", path);
  return map;
}

/**
 * Page metadata with a canonical URL, per-page hreflang and Open Graph.
 * `path` is the route after the locale, e.g. "/about" or "" for the home page.
 */
export function pageMetadata(
  locale: string,
  path: string,
  {
    title,
    description,
    image,
    type = "website",
  }: { title?: string; description?: string; image?: string | null; type?: "website" | "article" }
): Metadata {
  const url = localeUrl(locale, path);
  const desc = description ? clip(description, locale === "zh" ? 80 : 160) : undefined;
  return {
    ...(title ? { title } : {}),
    ...(desc ? { description: desc } : {}),
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      url,
      siteName: "SQA Group",
      locale: OG_LOCALE[locale] ?? "uz_UZ",
      ...(title ? { title } : {}),
      ...(desc ? { description: desc } : {}),
      images: [image ? absolute(image) : `${SITE_URL}/og.jpg`],
    },
  };
}

function absolute(src: string): string {
  return /^https?:\/\//.test(src) ? src : `${SITE_URL}${src.startsWith("/") ? "" : "/"}${src}`;
}

/** Search engines show about 160 characters of a description, or 80 Chinese ones. */
function clip(text: string, max: number): string {
  const plain = text.replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${space > 100 ? cut.slice(0, space) : cut}…`;
}
