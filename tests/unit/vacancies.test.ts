import { describe, expect, it } from "vitest";
import { closingMoment, isVacancyOpen, jobPosting, listItems, parseSalary, salaryMessage, tashkentDay } from "../../src/lib/vacancies";
import { detectResume, resumeFileName } from "../../src/lib/resume";

describe("vacancy deadline", () => {
  const closesAt = closingMoment("2027-01-15")!;

  it("accepts responses until the end of the last day in Tashkent", () => {
    expect(closesAt.toISOString()).toBe("2027-01-15T18:59:59.000Z");
    expect(isVacancyOpen({ published: true, closesAt }, new Date("2027-01-15T18:30:00Z"))).toBe(true);
    expect(isVacancyOpen({ published: true, closesAt }, new Date("2027-01-15T19:00:00Z"))).toBe(false);
  });
  it("stays open without a deadline and is never open as a draft", () => {
    expect(isVacancyOpen({ published: true, closesAt: null })).toBe(true);
    expect(isVacancyOpen({ published: false, closesAt: null })).toBe(false);
  });
  it("returns the same day to the admin form", () => {
    expect(tashkentDay(closesAt)).toBe("2027-01-15");
    expect(tashkentDay(null)).toBe("");
    expect(closingMoment("")).toBeNull();
  });
});

describe("list fields", () => {
  it("takes one item per line and drops pasted bullets and numbers", () => {
    expect(listItems("• Sinov o'tkazish\r\n- Bayonnoma\n\n2) Hisobot\n3 года опыта\n-20 °C gacha")).toEqual([
      "Sinov o'tkazish",
      "Bayonnoma",
      "Hisobot",
      "3 года опыта",
      "-20 °C gacha",
    ]);
  });
  it("treats a field filled with a dash as empty", () => {
    expect(listItems("-")).toEqual([]);
    expect(listItems(" — \n...")).toEqual([]);
  });
});

describe("salary field", () => {
  it("reads sums typed with spaces, dots or commas; empty means not stated", () => {
    expect(["5 000 000", "5.000.000", "5,000,000", "5\u00a0000\u00a0000"].map(parseSalary)).toEqual(Array(4).fill(5_000_000));
    expect(parseSalary("  ")).toBeNull();
  });
  it("refuses what cannot be a monthly pay in UZS", () => {
    for (const raw of ["5.5", "5 mln", "-5000000", "0", "99999999999"]) expect(parseSalary(raw)).toBeUndefined();
  });
});

describe("salary line", () => {
  it("picks the wording by what is filled in", () => {
    expect(salaryMessage({ salaryFrom: 5, salaryTo: 8 })).toEqual({ key: "salaryRange", values: { from: 5, to: 8 } });
    expect(salaryMessage({ salaryFrom: 5, salaryTo: 5 })).toEqual({ key: "salaryExact", values: { from: 5 } });
    expect(salaryMessage({ salaryFrom: 5, salaryTo: null })).toEqual({ key: "salaryFrom", values: { from: 5 } });
    expect(salaryMessage({ salaryFrom: null, salaryTo: 8 })).toEqual({ key: "salaryTo", values: { to: 8 } });
    expect(salaryMessage({ salaryFrom: null, salaryTo: null })).toBeNull();
  });
});

describe("JobPosting data", () => {
  const vacancy = {
    id: "v1",
    employment: "part",
    experience: "one",
    salaryFrom: 5_000_000,
    salaryTo: null,
    closesAt: null,
    publishedAt: new Date("2026-12-23T10:00:00Z"),
  };
  const posting = jobPosting({
    vacancy,
    url: "https://www.sqa.uz/ru/vacancies/x",
    title: "Лаборант",
    summary: null,
    sections: [{ title: "Обязанности", items: ["Испытания <b>"] }],
    address: "Zarkand 11",
  });

  it("escapes the text and states only what is known", () => {
    expect(posting.description).toBe("<p>Обязанности</p><ul><li>Испытания &lt;b&gt;</li></ul>");
    expect(posting.employmentType).toBe("PART_TIME");
    expect(posting.validThrough).toBeUndefined();
    expect(JSON.stringify(posting)).toContain('"minValue":5000000');
    expect(JSON.stringify(posting)).not.toContain("maxValue");
  });
  it("omits the salary when it is not published", () => {
    expect(jobPosting({ ...{ url: "", title: "", summary: null, sections: [], address: "" }, vacancy: { ...vacancy, salaryFrom: null } })).not.toHaveProperty("baseSalary");
  });
});

describe("CV files", () => {
  const zip = (...names: string[]) => Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from(names.join("\0"))]);

  it("recognises PDF, DOCX, JPG and PNG by content", () => {
    expect(detectResume(Buffer.from("%PDF-1.7\n..."))?.ext).toBe("pdf");
    expect(detectResume(zip("[Content_Types].xml", "word/document.xml"))?.ext).toBe("docx");
    expect(detectResume(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext).toBe("jpg");
    expect(detectResume(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))?.ext).toBe("png");
  });
  it("refuses programs, other archives, old Word files and macros", () => {
    expect(detectResume(Buffer.from("MZ this program cannot be run"))).toBeNull();
    expect(detectResume(zip("xl/workbook.xml"))).toBeNull();
    expect(detectResume(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]))).toBeNull();
    expect(detectResume(zip("word/document.xml", "word/vbaProject.bin"))).toBeNull();
    expect(detectResume(Buffer.alloc(0))).toBeNull();
  });
  it("gives the file a safe name with the real extension", () => {
    expect(resumeFileName("Резюме Иванов.pdf.exe", "pdf")).toBe("Резюме Иванов.pdf.pdf");
    expect(resumeFileName('../../etc/"passwd"\r\n.docx', "docx")).toBe(".. .. etc passwd.docx");
    expect(resumeFileName("💼.pdf", "pdf")).toBe("resume.pdf");
  });
});
