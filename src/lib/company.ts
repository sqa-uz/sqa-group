/**
 * Legal details of the company. Source: Public offer v.1.1, section 9
 * (public/documents/Oferta v.1.1.pdf). Change them only from a signed document.
 */
export const COMPANY = {
  stir: "302714454",
  vatCode: "326100092963",
  oked: "70220",
  account: "20208000000257426001",
  bankMfo: "01071",
  bank: {
    uz: "«Orient Finans» XAT banki, «Chilonzor» BXM, Toshkent sh.",
    ru: "ЧАКБ «Orient Finans», ЦБУ «Чиланзор», г. Ташкент",
    en: "Orient Finans Bank, Chilanzar branch, Tashkent",
  },
  director: {
    uz: "Yuldashev Diyor Xabibullayevich",
    ru: "Юлдашев Диёр Хабибуллаевич",
    en: "Diyor Yuldashev",
  },
  phones: ["+998 95 195 80 40"],
  email: "info@sqa.uz",
} as const;

export const PHONE_MAIN = "+998 95 195 80 40";
export const PHONE_MAIN_TEL = "tel:+998951958040";

/** Accreditation certificate numbers exactly as printed on the O'ZAK certificates. */
export const ACCREDITATION = {
  body: "O'ZAK.MS.0052",
  labSqa: "O'ZAK.SL.0162",
  labSlab: "O'ZAK.SL.0437",
} as const;

export const OFFER_PDF = "/documents/Oferta%20v.1.1.pdf";

/** Names of people and banks stay in Latin letters on the Chinese pages. */
export function pick(value: Record<"uz" | "ru" | "en", string>, locale: string): string {
  return value[locale as "uz" | "ru" | "en"] ?? value.en;
}
