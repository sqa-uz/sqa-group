import { defineRouting } from "next-intl/routing";

export const locales = ["uz", "ru", "en", "zh"] as const;
export type Locale = (typeof locales)[number];

/** Every published item has these three; the admin panel is in the same three. Chinese is optional. */
export const requiredLocales = ["uz", "ru", "en"] as const;
export type RequiredLocale = (typeof requiredLocales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "uz",
  localePrefix: "always",
  // Always open the Uzbek version first; don't switch by browser language or a remembered choice.
  localeDetection: false,
});
