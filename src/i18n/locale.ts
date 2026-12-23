/** Regional tag for Intl dates and numbers. */
const INTL_TAGS: Record<string, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-GB", zh: "zh-CN" };

export function intlLocale(locale: string): string {
  return INTL_TAGS[locale] ?? INTL_TAGS.en;
}

/** <html lang>: our Chinese texts use simplified characters. */
export function htmlLang(locale: string): string {
  return locale === "zh" ? "zh-Hans" : locale;
}

/** The certificates print dates as 11.01.2027; a Chinese reader could take that for 1 November. */
export function certificateDate(date: string, locale: string): string {
  if (locale !== "zh") return date;
  const [day, month, year] = date.split(".").map(Number);
  return `${year}年${month}月${day}日`;
}

/** Chinese is optional in the admin panel: content without a Chinese text is shown in English. */
export function contentLocales(locale: string): string[] {
  return locale === "zh" ? ["zh", "en"] : [locale];
}

/**
 * Prisma arguments for `include: { translations }`: one row, in the page language or its fallback.
 * Descending order puts "zh" before "en".
 */
export function translationFor(locale: string) {
  return { where: { locale: { in: contentLocales(locale) } }, orderBy: { locale: "desc" as const }, take: 1 };
}
