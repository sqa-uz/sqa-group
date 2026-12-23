import { locales, requiredLocales } from "@/i18n/routing";

type Translation = Record<string, unknown> & { locale?: unknown };

/**
 * Publishing rule: an item may only be published when uz, ru and en
 * translations exist and every required field is non-empty.
 * Chinese may be left out altogether (the page then shows English), but not half-filled.
 * Returns the list of missing locale/field pairs (empty = OK to publish).
 */
export function missingTranslations(
  translations: Translation[],
  requiredFields: string[]
): string[] {
  const problems: string[] = [];
  for (const locale of locales) {
    const t = translations.find((tr) => tr.locale === locale);
    if (!isRequired(locale) && !hasAnyText(t)) continue;
    if (!t) {
      problems.push(`${locale}: missing translation`);
      continue;
    }
    for (const field of requiredFields) {
      if (!hasText(t[field])) problems.push(`${locale}: ${field} is empty`);
    }
  }
  return problems;
}

function isRequired(locale: string) {
  return (requiredLocales as readonly string[]).includes(locale);
}

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function hasAnyText(translation: Translation | undefined): boolean {
  return Object.entries(translation ?? {}).some(([key, value]) => key !== "locale" && hasText(value));
}
