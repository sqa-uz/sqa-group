/**
 * Schemes of paragraph 93 of the Regulation on product certification
 * (Annex 2 to Cabinet of Ministers Resolution No. 502 of 14.08.2024, as amended by No. 472 of 07.09.2026).
 * `mark`: the scheme requires the conformity mark. `inScope`: listed in our accreditation scope O'ZAK.MS.0052.
 * `seller`: a seller (importer) may also apply, not only the manufacturer.
 */
export const SCHEMES = [
  { key: "1S", mark: true, inScope: true, seller: false },
  { key: "2S", mark: true, inScope: true, seller: false },
  { key: "3S", mark: true, inScope: true, seller: true },
  { key: "3A", mark: true, inScope: false, seller: true },
  { key: "4S", mark: false, inScope: true, seller: true },
  { key: "5S", mark: true, inScope: false, seller: false },
  { key: "6S", mark: true, inScope: false, seller: false },
  { key: "7S", mark: true, inScope: false, seller: false },
  { key: "8S", mark: true, inScope: false, seller: false },
  { key: "9S", mark: false, inScope: true, seller: true },
] as const;

export type SchemeKey = (typeof SCHEMES)[number]["key"];

/** Scheme codes as written in each language: 1С (Cyrillic) in Russian, 1S in Uzbek, 1C in English. */
export function schemeCode(key: string, locale: string) {
  if (key === "3A") return locale === "ru" ? "3А" : "3A";
  const n = key.slice(0, -1);
  return n + (locale === "ru" ? "С" : locale === "uz" ? "S" : "C");
}

export const SUPPLIES = ["serial", "batch", "contract", "single"] as const;
export type Supply = (typeof SUPPLIES)[number];

/**
 * The scheme for a way of supply. `yes` answers the second question: for serial products, whether the manufacturer
 * holds a management system certificate; for a single item, whether it equips an enterprise.
 */
export function pickScheme(supply: Supply, yes: boolean): SchemeKey {
  if (supply === "serial") return yes ? "2S" : "1S";
  if (supply === "single") return yes ? "9S" : "4S";
  return supply === "batch" ? "3S" : "3A";
}
