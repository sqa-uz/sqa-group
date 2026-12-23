import { pageMetadata, localeUrl } from "@/lib/seo";
import { intlLocale, translationFor } from "@/i18n/locale";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { guardPage } from "@/lib/pageSettings";
import { prisma } from "@/lib/prisma";
import { isVacancyOpen, jobPosting, listItems, salaryMessage } from "@/lib/vacancies";
import { ShareButtons } from "@/components/public/ArticleTools";
import RespondSection from "@/components/public/RespondSection";
import Reveal from "@/components/public/Reveal";

export const revalidate = 3600;

const findVacancy = (slug: string, locale: string) =>
  prisma.vacancy.findUnique({ where: { slug }, include: { translations: translationFor(locale) } });

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const vacancy = await findVacancy(slug, locale);
  const tr = vacancy?.translations[0];
  const t = await getTranslations({ locale, namespace: "vacancies" });
  return {
    ...pageMetadata(tr?.locale ?? locale, `/vacancies/${slug}`, {
      title: tr ? `${tr.title} — ${t("title")}` : t("title"),
      description: tr?.summary || (tr && listItems(tr.duties).join("; ")) || t("intro"),
    }),
    // a closed vacancy stays readable by its link but leaves the search results
    ...(vacancy && isVacancyOpen(vacancy) ? {} : { robots: { index: false } }),
  };
}

export default async function VacancyPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  await guardPage("vacancies");
  const [t, tn, tc] = await Promise.all([getTranslations("vacancies"), getTranslations("news"), getTranslations("contacts")]);

  const vacancy = await findVacancy(slug, locale);
  if (!vacancy?.published || !vacancy.translations[0]) notFound();
  const tr = vacancy.translations[0];
  const open = isVacancyOpen(vacancy);
  const url = localeUrl(locale, `/vacancies/${vacancy.slug}`);
  const salary = salaryMessage(vacancy);
  const dateFmt = new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "long",
    timeZone: "Asia/Tashkent",
  });

  const sections = (["duties", "requirements", "conditions"] as const)
    .map((key) => ({ title: t(key), items: listItems(tr[key]) }))
    .filter((section) => section.items.length > 0);
  const facts = [
    { label: t("department"), value: t(`departments.${vacancy.department}`) },
    { label: t("employment"), value: t(`employmentTypes.${vacancy.employment}`) },
    { label: t("experience"), value: t(`experienceLevels.${vacancy.experience}`) },
    { label: t("place"), value: tc("address") },
    ...(vacancy.closesAt ? [{ label: t("closes"), value: dateFmt.format(vacancy.closesAt) }] : []),
  ];

  return (
    <article className="mx-auto max-w-[1200px] px-4 py-14">
      {open && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              jobPosting({ vacancy, url, title: tr.title, summary: tr.summary, sections, address: tc("address") })
            ).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <Reveal>
        <Link href="/vacancies" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <span aria-hidden="true">←</span> {t("all")}
        </Link>
        <h1 className="mt-6 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-[2.6rem]">{tr.title}</h1>
        {tr.summary && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{tr.summary}</p>}
      </Reveal>

      {!open && (
        // the same anchor as the form: links to it still lead somewhere useful
        <div id="respond" role="status" className="mt-8 scroll-mt-32 rounded-card border border-amber-500/35 bg-amber-500/[0.08] p-5">
          <p className="font-bold">{t("closedTitle")}</p>
          <p className="mt-1 leading-relaxed text-ink-soft">{t("closedText")}</p>
          <Link href="/vacancies" className="mt-3 inline-block font-semibold text-primary hover:underline">
            {t("all")} →
          </Link>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <aside className="lg:col-start-2 lg:row-start-1">
          <div className="card p-6 lg:sticky lg:top-32">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{t("salary")}</p>
            <p className="mt-1 text-xl font-bold leading-snug">{salary ? t(salary.key, salary.values) : t("salaryNone")}</p>
            {salary && <p className="mt-0.5 text-sm text-ink-soft">{t("salaryNote")}</p>}
            {open && (
              <a href="#respond" className="mt-5 block rounded-card bg-primary px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-bright">
                {t("respond")}
              </a>
            )}
            <dl className="mt-6 space-y-4 border-t border-line pt-5 text-sm">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-ink-soft">{fact.label}</dt>
                  <dd className="mt-0.5 font-semibold leading-snug">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>

        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
          {sections.map((section) => (
            <Reveal key={section.title}>
              <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
              <ul className="mt-4 max-w-[720px] list-disc space-y-2.5 pl-5 leading-relaxed text-ink-soft marker:text-primary">
                {section.items.map((item, i) => (
                  <li key={i} className="pl-1">{item}</li>
                ))}
              </ul>
            </Reveal>
          ))}
          {open && <ShareButtons url={url} title={tr.title} label={tn("share")} copyLabel={tn("copyLink")} copiedLabel={tn("linkCopied")} />}
        </div>
      </div>

      {open && <RespondSection title={t("formTitle")} text={t("formText")} vacancyId={vacancy.id} />}
    </article>
  );
}
