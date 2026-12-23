import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ru from "../../messages/ru.json";
import uz from "../../messages/uz.json";
import zh from "../../messages/zh.json";
import zhNames from "../../src/data/certification-scope.zh.json";
import { certificateDate, contentLocales, translationFor } from "../../src/i18n/locale";
import { readingMinutes } from "../../src/lib/article";
import { ITEMS, search, type ScopeNames } from "../../src/lib/scopeSearch";

const names = zhNames as unknown as ScopeNames;

/** Every string of a message file by its path: "about.units.0.title" -> text. */
function strings(node: unknown, path = ""): [string, string][] {
  if (typeof node === "string") return [[path, node]];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => strings(value, path ? `${path}.${key}` : key));
}
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{\s*(\w+)|<(\w+)>/g)].map((m) => m[1] ?? m[2]))].sort();

describe("message files", () => {
  const base = strings(uz);
  for (const [locale, messages] of Object.entries({ ru, en, zh })) {
    it(`${locale} has the same texts and placeholders as uz`, () => {
      const other = new Map(strings(messages));
      expect([...other.keys()].sort()).toEqual(base.map(([key]) => key).sort());
      for (const [key, text] of base) expect([key, placeholders(other.get(key)!)]).toEqual([key, placeholders(text)]);
    });
  }
  it("keeps certificate numbers, standards and links the same in Chinese", () => {
    for (const [i, unit] of uz.about.units.entries()) {
      const { code, standard, href } = zh.about.units[i];
      expect({ code, standard, href }).toEqual({ code: unit.code, standard: unit.standard, href: unit.href });
    }
  });
});

describe("Chinese names of the accreditation scope", () => {
  it("cover every position and hold no Cyrillic", () => {
    expect(Object.keys(names)).toEqual(ITEMS.map((i) => i.n));
    for (const [name, words] of Object.values(names)) {
      expect(name).toMatch(/\p{Script=Han}/u);
      expect(name + words).not.toMatch(/\p{Script=Cyrillic}/u);
    }
  });
  it("are searched together with the original names", () => {
    const found = (query: string) => search(query, names).items.map((i) => i.n);
    expect(found("石蜡蜡烛")).toEqual(["1.1"]);
    expect(found("свечи")).toEqual(["1.1"]);
    expect(found("马桶")).toEqual(["1.33", "1.96"]);
    expect(search("石蜡蜡烛").items).toEqual([]);
  });
  it("match words typed together, but only when every part is there", () => {
    expect(search("塑料水管", names).items.map((i) => i.n)).toContain("1.2");
    expect(search("电动自行车", names).items).toEqual([]);
  });
});

describe("Chinese pages", () => {
  it("fall back to English content, the other languages do not", () => {
    expect(contentLocales("zh")).toEqual(["zh", "en"]);
    expect(contentLocales("ru")).toEqual(["ru"]);
    // one row is taken in descending order: "zh" when it exists, "en" otherwise
    expect(translationFor("zh")).toMatchObject({ orderBy: { locale: "desc" }, take: 1 });
    expect(["en", "zh"].sort().reverse()[0]).toBe("zh");
  });
  it("write certificate dates the Chinese way", () => {
    expect(certificateDate("11.01.2027", "zh")).toBe("2027年1月11日");
    expect(certificateDate("11.01.2027", "ru")).toBe("11.01.2027");
  });
  it("count characters for the reading time", () => {
    expect(readingMinutes("检测报告".repeat(300))).toBe(3);
    expect(readingMinutes("word ".repeat(360))).toBe(2);
  });
});
