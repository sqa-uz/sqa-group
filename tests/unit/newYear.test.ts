import { describe, expect, it } from "vitest";
import { newYear } from "@/lib/newYear";

describe("New Year season", () => {
  it("runs from 20 December to 10 January by Tashkent time", () => {
    expect(newYear(new Date("2026-12-19T18:59:00Z"))).toBeNull(); // 23:59 on the 19th
    expect(newYear(new Date("2026-12-19T19:00:00Z"))).toBe(2027); // midnight
    expect(newYear(new Date("2026-12-31T19:00:00Z"))).toBe(2027);
    expect(newYear(new Date("2027-01-10T18:59:00Z"))).toBe(2027);
    expect(newYear(new Date("2027-01-10T19:00:00Z"))).toBeNull();
    expect(newYear(new Date("2027-07-01T00:00:00Z"))).toBeNull();
  });
});
