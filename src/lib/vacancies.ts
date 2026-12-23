import type { Prisma } from "@prisma/client";
import { SITE_URL } from "@/lib/seo";

/* Values stored in the database. A new one needs a migration (CHECK constraints) and labels in messages/ and i18n/admin.ts. */
export const VACANCY_DEPARTMENTS = ["certification", "laboratory", "slab", "administration"] as const;
export const EMPLOYMENT_TYPES = ["full", "part", "temporary", "internship"] as const;
export const EXPERIENCE_LEVELS = ["none", "one", "three", "five"] as const;

export type VacancyDepartment = (typeof VACANCY_DEPARTMENTS)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const VACANCY_REQUIRED = ["title", "duties", "requirements"] as const;

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
/** All CVs together. The nightly dump keeps 30 copies, so this bounds what a flood of uploads can take from the disk. */
export const MAX_RESUME_STORAGE = 500 * 1024 * 1024;
export const RESUME_ACCEPT = ".pdf,.docx,.jpg,.jpeg,.png";

type Openness = { published: boolean; closesAt: Date | null };

/** Published and still accepting responses. */
export function isVacancyOpen(vacancy: Openness, now = new Date()): boolean {
  return vacancy.published && (!vacancy.closesAt || vacancy.closesAt >= now);
}

/** The same rule as isVacancyOpen, as a database filter. */
export function openVacancies(now = new Date()): Prisma.VacancyWhereInput {
  return { published: true, OR: [{ closesAt: null }, { closesAt: { gte: now } }] };
}

/** "2027-01-15" from the admin form -> the end of that day in Tashkent. */
export function closingMoment(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T23:59:59+05:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The Tashkent calendar day of a date, as <input type="date"> needs it. */
export function tashkentDay(date: Date | string | null | undefined): string {
  return date ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date(date)) : "";
}

/** One list item per line; bullets and numbers pasted from Word are dropped, and so is a lone dash. */
export function listItems(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-–—•·*▪●]|\d+[.)])\s+/, "").trim())
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
}

/** "5 000 000" -> 5000000, "" -> null (not stated), anything that cannot be a monthly pay in UZS -> undefined. */
export function parseSalary(raw: string): number | null | undefined {
  const digits = raw.replace(/[\s.,]/g, "");
  if (!digits) return null;
  const value = /^\d{1,10}$/.test(digits) ? Number(digits) : 0;
  return value >= 100_000 && value <= 2_000_000_000 ? value : undefined;
}

/** Message key and numbers for the salary line; null when the salary is not stated. */
export function salaryMessage({
  salaryFrom: from,
  salaryTo: to,
}: {
  salaryFrom: number | null;
  salaryTo: number | null;
}): { key: string; values: Record<string, number> } | null {
  if (from && to) return from === to ? { key: "salaryExact", values: { from } } : { key: "salaryRange", values: { from, to } };
  if (from) return { key: "salaryFrom", values: { from } };
  if (to) return { key: "salaryTo", values: { to } };
  return null;
}

const EMPLOYMENT_SCHEMA: Record<string, string> = {
  full: "FULL_TIME",
  part: "PART_TIME",
  temporary: "TEMPORARY",
  internship: "INTERN",
};
const EXPERIENCE_MONTHS: Record<string, number> = { one: 12, three: 36, five: 60 };

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** schema.org JobPosting. Holds only what the page itself shows. */
export function jobPosting({
  vacancy,
  url,
  title,
  summary,
  sections,
  address,
}: {
  vacancy: {
    id: string;
    employment: string;
    experience: string;
    salaryFrom: number | null;
    salaryTo: number | null;
    closesAt: Date | null;
    publishedAt: Date | null;
  };
  url: string;
  title: string;
  summary: string | null;
  sections: { title: string; items: string[] }[];
  address: string;
}) {
  const months = EXPERIENCE_MONTHS[vacancy.experience];
  const description =
    (summary ? `<p>${escapeHtml(summary)}</p>` : "") +
    sections
      .map((s) => `<p>${escapeHtml(s.title)}</p><ul>${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`)
      .join("");

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description,
    url,
    identifier: { "@type": "PropertyValue", name: "SQA Group", value: vacancy.id },
    datePosted: vacancy.publishedAt?.toISOString(),
    validThrough: vacancy.closesAt?.toISOString(),
    employmentType: EMPLOYMENT_SCHEMA[vacancy.employment],
    directApply: true,
    hiringOrganization: {
      "@type": "Organization",
      name: "Standart and Quality Assessment Group",
      sameAs: SITE_URL,
      logo: `${SITE_URL}/images/logo/logo-black.jpg`,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: address,
        addressLocality: "Toshkent",
        postalCode: "100043",
        addressCountry: "UZ",
      },
    },
    experienceRequirements: months
      ? { "@type": "OccupationalExperienceRequirements", monthsOfExperience: months }
      : "no requirements",
    ...(vacancy.salaryFrom || vacancy.salaryTo
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "UZS",
            value: {
              "@type": "QuantitativeValue",
              unitText: "MONTH",
              ...(vacancy.salaryFrom === vacancy.salaryTo
                ? { value: vacancy.salaryFrom }
                : { minValue: vacancy.salaryFrom ?? undefined, maxValue: vacancy.salaryTo ?? undefined }),
            },
          },
        }
      : {}),
  };
}
