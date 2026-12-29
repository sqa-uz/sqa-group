import { describe, expect, it } from "vitest";
import { pickScheme, schemeCode, SCHEMES } from "@/lib/schemes";

describe("scheme picker", () => {
  it("follows paragraph 93 of the Regulation", () => {
    expect(pickScheme("serial", false)).toBe("1S");
    expect(pickScheme("serial", true)).toBe("2S");
    expect(pickScheme("batch", false)).toBe("3S");
    expect(pickScheme("contract", false)).toBe("3A");
    expect(pickScheme("single", false)).toBe("4S");
    expect(pickScheme("single", true)).toBe("9S");
  });
  it("only 3A of the offered schemes is outside our scope", () => {
    const offered = ["1S", "2S", "3S", "3A", "4S", "9S"];
    expect(SCHEMES.filter((s) => offered.includes(s.key) && !s.inScope).map((s) => s.key)).toEqual(["3A"]);
  });
  it("writes the code in the language of the page", () => {
    expect([schemeCode("3S", "ru"), schemeCode("3S", "uz"), schemeCode("3S", "en"), schemeCode("3A", "ru")]).toEqual(["3С", "3S", "3C", "3А"]);
  });
});
