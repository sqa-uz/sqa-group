import { pageMetadata } from "@/lib/seo";
import { intlLocale, translationFor } from "@/i18n/locale";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { guardPage } from "@/lib/pageSettings";
import { prisma } from "@/lib/prisma";
import { openVacancies, salaryMessage } from "@/lib/vacancies";
import LearnChevron from "@/components/public/LearnChevron";
import RespondSection from "@/components/public/RespondSection";
import Reveal from "@/components/public/Reveal";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vacancies" });
  return pageMetadata(locale, "/vacancies", { title: t("title"), description: t("intro") });
}

export default async function VacanciesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("vacancies");
  const t = await getTranslations("vacancies");

  const rows = await prisma.vacancy.findMany({
    where: openVacancies(),
    orderBy: { publishedAt: "desc" },
    include: { translations: translationFor(locale) },
  });
  const vacancies = rows.filter((v) => v.translations[0]);
  const dayFmt = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Tashkent",
  });

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-14">
      <Reveal>
        <p className="eyebrow mb-2">{t("eyebrow")}</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{t("intro")}</p>
      </Reveal>

      {vacancies.length > 0 && (
        <Reveal delay={80}>
          <ul className="card mt-10 divide-y divide-line">
            {vacancies.map((v) => {
              const tr = v.translations[0];
              const salary = salaryMessage(v);
              const experience = t(`experienceLevels.${v.experience}`);
              return (
                <li key={v.id}>
                  <Link
                    href={`/vacancies/${v.slug}`}
                    className="t-learn group grid gap-x-10 gap-y-4 p-5 transition-colors hover:bg-band sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                  >
                    <div>
                      <h2 className="text-xl font-bold leading-snug text-ink group-hover:text-primary">{tr.title}</h2>
                      <p className="mt-1.5 text-sm font-medium text-ink-soft">
                        {[
                          t(`departments.${v.department}`),
                          t(`employmentTypes.${v.employment}`),
                          v.experience === "none" ? experience : `${t("experience")}: ${experience}`,
                        ].join(" · ")}
                      </p>
                      {tr.summary && <p className="mt-2.5 max-w-2xl leading-relaxed text-ink-soft">{tr.summary}</p>}
                    </div>
                    <div className="flex items-center justify-between gap-6 md:text-right">
                      <div>
                        <p className="font-bold text-ink">{salary ? t(salary.key, salary.values) : t("salaryOpen")}</p>
                        {v.closesAt && <p className="mt-1 text-sm text-ink-soft">{t("closesShort", { date: dayFmt.format(v.closesAt) })}</p>}
                      </div>
                      <span className="shrink-0 text-primary">
                        <LearnChevron size={18} />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Reveal>
      )}

      <RespondSection
        title={vacancies.length > 0 ? t("generalTitle") : t("emptyTitle")}
        text={vacancies.length > 0 ? t("generalText") : t("emptyText")}
      />
    </div>
  );
}
