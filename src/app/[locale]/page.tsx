import Image from "next/image";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { getDisabledPageKeys } from "@/lib/pageSettings";
import AccreditationRibbon from "@/components/public/AccreditationRibbon";
import BaubleTest from "@/components/public/BaubleTest";
import HeroVideo from "@/components/public/HeroVideo";
import HeroCheck from "@/components/public/HeroCheck";
import Tilt from "@/components/public/Tilt";
import PartnerMarquee from "@/components/public/PartnerMarquee";
import SectionHeading from "@/components/public/SectionHeading";
import StaffCard from "@/components/public/StaffCard";
import NewsCard from "@/components/public/NewsCard";
import Reveal from "@/components/public/Reveal";
import SpinningCounter from "@/components/public/SpinningCounter";
import StaggerReveal from "@/components/public/StaggerReveal";
import LearnChevron from "@/components/public/LearnChevron";
import SchemePicker, { type PickerText, type SchemeCard } from "@/components/public/SchemePicker";
import ExportSection from "@/components/public/ExportSection";
import CertificateCheck from "@/components/public/CertificateCheck";
import StatusCheck from "@/components/public/StatusCheck";
import StepsFile from "@/components/public/StepsFile";
import ProductGroups from "@/components/public/ProductGroups";
import { ITEMS } from "@/lib/scopeSearch";
import { newYear } from "@/lib/newYear";
import { schemeCode, SCHEMES, type SchemeKey } from "@/lib/schemes";
import { pageMetadata } from "@/lib/seo";
import { intlLocale, translationFor } from "@/i18n/locale";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const title = t("metaTitle");
  const meta = pageMetadata(locale, "", { title, description: t("heroText") });
  // The layout template would append "· SQA Group" a second time.
  return { ...meta, title: { absolute: title } };
}

const UNIQUE_CODES = new Set(ITEMS.flatMap((i) => i.codes)).size;

const HEADING = "text-balance text-[1.75rem] font-extrabold leading-tight tracking-tight lg:text-[2.5rem]";

/** Service photos, free under the Unsplash License (unsplash.com/license). */
const PHOTO = {
  // unsplash.com/photos/yKnIbJV0RbY: a hand ticking off a checklist (no faces)
  certification: "https://images.unsplash.com/photo-1754548930574-6a995e5eb5a7?auto=format&fit=crop&w=1600&q=80",
  // unsplash.com/photos/fXv3QaHccgA: product testing room (bicycles)
  laboratory: "https://images.unsplash.com/photo-1700727448542-50531bc60211?auto=format&fit=crop&w=1200&q=80",
  // unsplash.com/photos/PkHf7BUWbtk: electrical measurements with a tester
  sLab: "https://images.unsplash.com/photo-1758101755915-462eddc23f57?auto=format&fit=crop&w=1200&q=80",
};

/** Product groups of the accreditation scope, each with a line icon and a search that finds it (the scope itself is in Russian). */
const GROUP_LINKS: { q: string; zh: string; icon: string }[] = [
  { q: "трубы", zh: "管", icon: "M5 7H19A2.4 5 0 0 1 19 17H5A2.4 5 0 0 1 5 7A2.4 5 0 0 1 5 17M5 9.5A1.2 2.5 0 0 0 5 14.5A1.2 2.5 0 0 0 5 9.5" },
  { q: "посуда", zh: "餐具", icon: "M4 11h16a8 8 0 0 1-16 0zM8 4v3M12 3v4M16 4v3M9 20h6" },
  { q: "фанера", zh: "胶合板", icon: "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4" },
  { q: "бумага", zh: "纸", icon: "M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 15h7M9 19h4" },
  { q: "плитки", zh: "陶瓷砖", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { q: "линолеум", zh: "卷材地板", icon: "M4 6a3 3 0 0 1 6 0v12a3 3 0 0 1-6 0zM7 3h13v15H10" },
  { q: "мебель", zh: "家具", icon: "M6 3v10h12V3M5 13h14v3H5zM6 16v5M18 16v5" },
  { q: "спортивн", zh: "体育", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" },
  { q: "велосипеды", zh: "自行车", icon: "M6 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM6 14.5l4-7h5l3 7M10 7.5h-2M12 14.5l3-7" },
  { q: "обувь", zh: "鞋", icon: "M3 17V8h5l2 4 6 1.5a4 4 0 0 1 4 3.5v1H3zM3 20h18" },
  { q: "упаковка", zh: "包装", icon: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8" },
  { q: "термосы", zh: "保温瓶", icon: "M9 3h6v3H9zM8 6h8l1 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9z M7 11h10" },
];

/** Reference pages, each with its PDF where the page is built around one. */
const DOC_ROWS = [
  {
    href: "/accreditation/certification",
    title: "accredCertTitle",
    teaser: "accredCertTeaser",
    pdfs: [{ href: "/documents/sqa-certification-body-scope.pdf", label: "O'ZAK.MS.0052" }],
  },
  {
    href: "/accreditation/laboratories",
    title: "accredLabTitle",
    teaser: "accredLabTeaser",
    pdfs: [
      { href: "/documents/sqa-laboratory-scope.pdf", label: "O'ZAK.SL.0162" },
      { href: "/documents/sqa-s-lab-scope.pdf", label: "O'ZAK.SL.0437" },
    ],
  },
  {
    href: "/accreditation/schemes",
    title: "schemesTitle",
    teaser: "schemesTeaser",
    pdfs: [],
  },
  {
    href: "/financing",
    title: "financingTitle",
    teaser: "financingTeaser",
    pdfs: [],
  },
] as const;

export const revalidate = 3600;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tt = await getTranslations("team");
  const tc = await getTranslations("common");
  const tn = await getTranslations("nav");
  const ta = await getTranslations("about");
  const ts = await getTranslations("status");
  const tcc = await getTranslations("certCheck");
  const staffCount = await prisma.staff.count({ where: { published: true } });
  const steps = ta.raw("steps") as { title: string; text: string }[];
  const groups = ta.raw("groups") as string[];
  const groupsShort = t.raw("groupsShort") as string[];
  // the page is rebuilt every hour, so the season starts and ends by itself
  const greetYear = newYear(new Date());
  const tb = await getTranslations("beyond");
  const tp = await getTranslations("picker");
  const tsch = await getTranslations("schemes");
  const validity = tsch.raw("validity") as { title: string; text: string }[];
  const valid: Partial<Record<SchemeKey, string>> = { "1S": validity[0].text, "2S": validity[0].text, "3S": validity[1].text, "3A": validity[2].text };
  const schemeCards: Partial<Record<SchemeKey, SchemeCard>> = {};
  for (const s of SCHEMES) {
    if (!["1S", "2S", "3S", "3A", "4S", "9S"].includes(s.key)) continue;
    const until = valid[s.key];
    schemeCards[s.key] = {
      code: schemeCode(s.key, locale),
      title: tsch(`schemes.${s.key}.title`),
      text: tsch(`schemes.${s.key}.text`),
      facts: [
        { label: tsch("applicantLabel"), value: tsch(s.seller ? "applicantMakerOrSeller" : "applicantMaker") },
        ...(until ? [{ label: tp("validity"), value: until }] : []),
        { label: tsch("markLabel"), value: tsch(s.mark ? "markYes" : "markNo") },
      ],
      note: !s.inScope ? tp("outNote") : s.key === "1S" || s.key === "2S" ? tp("serialNote") : undefined,
    };
  }
  const units = ta.raw("units") as { code: string; standard: string; valid: string }[];
  const chips = t.raw("searchChips") as { code: string; label: string }[];
  const stats = [
    { value: 3, label: ta("statAccreditations") },
    { value: ITEMS.length, label: ta("statProducts") },
    { value: UNIQUE_CODES, label: ta("statCodes") },
    ...(staffCount > 0 ? [{ value: staffCount, label: ta("statTeam") }] : []),
  ];
  const disabledPages = await getDisabledPageKeys();
  const messages = await getMessages();
  const checks = [
    ...(disabledPages.includes("status") ? [] : [{ title: ts("title"), text: ts("intro"), form: <StatusCheck later /> }]),
    ...(disabledPages.includes("verify") ? [] : [{ title: tcc("title"), text: tcc("intro"), form: <CertificateCheck later /> }]),
  ];

  const [staff, news, partners] = await Promise.all([
    prisma.staff.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      take: 4,
      include: { translations: translationFor(locale) },
    }),
    prisma.news.findMany({
      where: { status: "published" },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: { translations: translationFor(locale) },
    }),
    prisma.partner.findMany({
      where: { published: true },
      orderBy: { order: "asc" },
      include: { translations: translationFor(locale) },
    }),
  ]);

  const deptLabel = (d: string) =>
    d === "laboratory" ? tt("deptLaboratory") : d === "slab" ? tt("deptSlab") : d === "specialists" ? tt("deptSpecialists") : d === "management" ? tt("deptManagement") : tt("deptCertification");

  const dateFmt = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      {/* HERO: one promise, one action, and the live scope check over footage */}
      <section className="relative overflow-hidden bg-night text-white">
        <HeroVideo
          sources={[
            "/videos/hero-lab.mp4",
            "/videos/hero-testing.mp4",
            "/videos/hero-logistics.mp4",
            "/videos/hero-safety.mp4",
            "/videos/hero-office.mp4",
          ]}
        />
        <div className="relative mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-14 lg:py-20">
          <StaggerReveal className="hero-copy" stagger="var(--duration-micro)">
            {greetYear !== null && (
              <p className="t-stagger-line t-stagger-line--1 mb-4 text-lg font-semibold sm:text-xl">
                <a href="#new-year" className="inline-flex min-h-8 items-center gap-2.5 text-[#ffe9c7] hover:text-white">
                  <svg width="24" height="28" viewBox="0 0 24 28" fill="none" aria-hidden="true">
                    <path d="M12 6V3.5a2 2 0 1 1 2 2" stroke="#ffe9c7" strokeWidth="1.5" strokeLinecap="round" />
                    <rect x="9" y="5.5" width="6" height="3.5" rx=".8" fill="#ffe9c7" />
                    <circle cx="12" cy="18" r="9.5" fill="#ff8a1c" />
                    <path d="M3 16.5q2.25-4 4.5 0t4.5 0 4.5 0 4.5 0M3 19.5q2.25 4 4.5 0t4.5 0 4.5 0 4.5 0" stroke="#1a2158" strokeWidth="1.6" />
                  </svg>
                  {t("newYear", { year: String(greetYear) })}
                </a>
              </p>
            )}
            <h1 className="t-stagger-line t-stagger-line--1 text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              {t("heroTitle")}
            </h1>
            <p className="t-stagger-line t-stagger-line--2 mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {t("heroText")}
            </p>
            {!disabledPages.includes("apply") && (
              <div className="t-stagger-line t-stagger-line--3 mt-8">
                <Link href="/apply" className="t-learn btn-press btn-accent inline-flex h-13 items-center gap-2 px-7 text-base">
                  {tn("apply")} <LearnChevron size={16} />
                </Link>
              </div>
            )}
          </StaggerReveal>
          {!disabledPages.includes("what-we-certify") && (
            <HeroCheck
              action={`/${locale}/what-we-certify`}
              chips={chips}
              popular={t("searchPopular")}
              showAll={t("searchShowAll")}
              canApply={!disabledPages.includes("apply")}
            />
          )}
        </div>
      </section>

      {/* SIGNATURE: accreditation ribbon */}
      <AccreditationRibbon />

      {/* NEW YEAR (20 December to 10 January): our own press tests a bauble */}
      {greetYear !== null && (
        <section id="new-year" className="scroll-mt-28 overflow-hidden bg-primary-deep text-white">
          <BaubleTest
            year={greetYear}
            text={{
              title: t("bauble.title", { year: String(greetYear) }),
              text: t("bauble.text"),
              start: t("bauble.start"),
              again: t("bauble.again"),
              sheet: t("bauble.sheet"),
              joke: t("bauble.joke"),
              mark: t("bauble.mark"),
              unit: t("bauble.unit"),
              picture: t("bauble.picture"),
            }}
            rows={["sample", "load", "shine", "mood"].map((k) => ({ label: t(`bauble.${k}`), value: t(`bauble.${k}Value`, { year: String(greetYear) }) }))}
          />
        </section>
      )}

      {/* KEY FIGURES: count up as they scroll in */}
      <section className="border-b border-line">
        <ul className="mx-auto grid max-w-[1200px] grid-cols-2 px-4 lg:grid-cols-4">
          {stats.map((s, i) => (
            <li key={s.label} className={`py-8 lg:py-10 ${i % 2 ? "pl-6" : ""} ${i > 0 ? "lg:border-l lg:border-line lg:pl-8" : ""}`}>
              <p className="text-4xl font-black tracking-tight text-primary sm:text-5xl">
                <SpinningCounter value={s.value} />
              </p>
              <p className="mt-1 max-w-[14rem] text-sm text-ink-soft">{s.label}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* EXPORT: a globe with the USA, Europe and China, and the documents each market asks for */}
      <ExportSection canApply={!disabledPages.includes("apply")} />

      {/* SERVICES: one large card for the certification body, two for the laboratories */}
      <section className="mx-auto max-w-[1200px] px-4 py-14">
        <Reveal>
          <h2 className={HEADING}>{t("servicesTitle")}</h2>
        </Reveal>
        <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:grid-rows-2">
          {/* certification body: full-bleed photo with the text laid over it */}
          <Reveal className="lg:row-span-2">
            <Link
              href="/accreditation/certification"
              className="t-learn card card-hover group relative flex h-full min-h-[380px] flex-col justify-end overflow-hidden border-0 text-white"
            >
              <Image
                src={PHOTO.certification}
                alt={t("certBodyCardTitle")}
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover object-[55%_center] transition-transform duration-500 group-hover:scale-105"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-primary-deep from-10% via-primary-deep/55 via-45% to-transparent to-80%" />
              <span className="absolute left-6 top-6 rounded-[2px] bg-white px-2.5 py-1 text-[11px] font-bold tracking-wide text-primary">
                ISO/IEC 17065
              </span>
              <div className="relative p-6 sm:p-8">
                <p className="text-sm font-semibold text-white/85">
                  {units[0]?.code} · {units[0]?.valid}
                </p>
                <h3 className="mt-2 text-2xl font-bold sm:text-3xl">{t("certBodyCardTitle")}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-white/90 sm:text-lg">{t("certBodyCardText")}</p>
                <span className="mt-5 inline-flex items-center gap-1 rounded-card bg-white px-4 py-2 text-sm font-semibold text-primary">
                  {tc("readMore")} <LearnChevron />
                </span>
              </div>
            </Link>
          </Reveal>

          {/* laboratories */}
          {[
            { title: t("lab1CardTitle"), text: t("lab1CardText"), img: PHOTO.laboratory, unit: units[1], href: "/accreditation/laboratories#sqa" },
            { title: t("lab2CardTitle"), text: t("lab2CardText"), img: PHOTO.sLab, unit: units[2], href: "/accreditation/laboratories#s-lab" },
          ].map((c, i) => (
            <Reveal key={c.title} delay={(i + 1) * 80}>
              <Link href={c.href} className="t-learn card card-hover group grid h-full overflow-hidden sm:grid-cols-[44%_1fr]">
                <div className="relative aspect-[16/9] overflow-hidden sm:aspect-auto sm:min-h-[200px]">
                  <Image
                    src={c.img}
                    alt={c.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 260px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-[2px] bg-white px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary">
                    ISO/IEC 17025
                  </span>
                </div>
                <div className="flex flex-col p-5">
                  <p className="text-sm font-semibold text-ink-soft">{c.unit?.code}</p>
                  <h3 className="mt-1.5 text-balance text-xl font-bold leading-snug text-ink group-hover:text-primary">{c.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{c.text}</p>
                  <p className="mt-3 text-sm font-semibold text-primary">{c.unit?.valid}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-primary">
                    {tc("readMore")} <LearnChevron />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SCHEME PICKER: two questions and the scheme that follows from them */}
      {!disabledPages.includes("schemes") && (
        <section id="scheme" className="scroll-mt-16 bg-band">
          <div className="mx-auto max-w-[1200px] px-4 py-14">
            <h2 className={HEADING}>{tp("title")}</h2>
            <p className="mt-3 max-w-2xl text-ink-soft sm:text-lg">{tp("text")}</p>
            <SchemePicker text={messages.picker as unknown as PickerText} cards={schemeCards} canApply={!disabledPages.includes("apply")} />
          </div>
        </section>
      )}

      {/* BEYOND: management systems and the conformity mark, beside a photo of our own laboratory */}
      <section>
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-14 lg:grid-cols-2 lg:gap-14">
          <Reveal className="h-full">
            <div className="relative aspect-[3/2] h-full w-full overflow-hidden lg:aspect-auto">
              <Image src="/images/office/ball-test.webp" alt={tc("officePhotoAlt")} fill quality={85} sizes="(max-width: 1024px) 100vw, 570px" className="object-cover" />
            </div>
          </Reveal>
          <Reveal delay={80}>
            <h2 className={HEADING}>{tb("title")}</h2>
            {(tb.raw("items") as { key: string; title: string; text: string; link: string }[])
              .filter((it) => it.key !== "export")
              .map((it) => (
                <div key={it.key} className="mt-6">
                  <h3 className="text-xl font-bold">{it.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">{it.text}</p>
                  <Link href={it.key === "mark" ? "/accreditation/schemes" : "/apply"} className="t-learn mt-2 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                    {it.link} <LearnChevron />
                  </Link>
                </div>
              ))}
          </Reveal>
        </div>
      </section>

      {/* HOW CERTIFICATION WORKS: scrolling opens the steps and fills in the applicant's file */}
      <section id="steps" className="bg-band">
        <StepsFile
          title={ta("stepsTitle")}
          steps={steps}
          rows={t.raw("caseRows") as { label: string; value: string }[]}
          file={{ title: t("caseTitle"), note: t("caseNote"), mark: t("caseMark") }}
        />
      </section>

      {/* PRODUCT GROUPS: each group opens the scope search */}
      {!disabledPages.includes("what-we-certify") && (
        <section id="groups">
          <ProductGroups
            title={ta("groupsTitle")}
            text={ta("groupsText")}
            linkText={ta("groupsLink")}
            groups={groups.map((name, i) => ({
              name,
              short: groupsShort[i] ?? name,
              q: GROUP_LINKS[i]?.[locale === "zh" ? "zh" : "q"] ?? "",
              icon: GROUP_LINKS[i]?.icon ?? "",
            }))}
          />
        </section>
      )}

      {/* CERTIFICATES: tilt like a hologram under the pointer; scopes, schemes and financing below */}
      <section className="bg-band">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-14 lg:grid-cols-[1fr_1.7fr]">
        <Reveal>
          <h2 className={HEADING}>{t("certificatesTitle")}</h2>
          <p className="mt-4 leading-relaxed text-ink-soft sm:text-lg">{t("certificatesText")}</p>
          <a href="https://akkred.uz" target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
            akkred.uz ↗
          </a>
        </Reveal>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { src: "/images/certificates/certification-body-2025.jpeg", caption: "O'ZAK.MS.0052", href: "/documents/sqa-certification-body-certificate.pdf" },
            { src: "/images/certificates/testing-laboratory-2025.jpeg", caption: "O'ZAK.SL.0162", href: "/documents/sqa-laboratory-certificate.pdf" },
            { src: "/images/certificates/s-lab-2026.jpeg", caption: "O'ZAK.SL.0437", href: "/documents/sqa-s-lab-certificate.pdf" },
          ].map((c, i) => (
            <Reveal key={c.caption} delay={i * 80}>
              <Tilt>
              <a href={c.href} target="_blank" rel="noopener noreferrer" className="card block overflow-hidden">
                <figure>
                  <div className="relative aspect-[3/4] bg-white">
                    <Image src={c.src} alt={c.caption} fill sizes="(max-width: 1024px) 33vw, 260px" className="object-contain p-2" />
                  </div>
                  <figcaption className="border-t border-line px-2 py-2 text-center text-[10px] font-bold tracking-wide text-ink-soft sm:text-xs">
                    {c.caption}
                  </figcaption>
                </figure>
              </a>
              </Tilt>
            </Reveal>
          ))}
        </div>
        </div>
        <div className="mx-auto max-w-[1200px] px-4 pb-16">
          <Reveal>
            <h3 className="mb-5 text-2xl font-bold tracking-tight sm:text-3xl">{t("docsTitle")}</h3>
            <ul className="grid gap-4 md:grid-cols-2">
              {DOC_ROWS.map((r) => (
                <li key={r.href} className="t-learn card card-hover group relative flex flex-col p-6 sm:p-7">
                  <Link href={r.href} className="flex items-start justify-between gap-4 text-xl font-bold leading-snug text-ink after:absolute after:inset-0 group-hover:text-primary">
                    {t(r.title)}
                    <span className="mt-1 shrink-0 text-primary">
                      <LearnChevron size={20} />
                    </span>
                  </Link>
                  <p className="mt-2 leading-relaxed text-ink-soft">{t(r.teaser)}</p>
                  {r.pdfs.length > 0 && (
                    <div className="mt-auto flex flex-wrap gap-2.5 pt-4">
                      {r.pdfs.map((f) => (
                        <a
                          key={f.href}
                          href={f.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative z-10 inline-flex min-h-10 items-center gap-2 rounded-card bg-band px-3.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                          </svg>
                          PDF, {f.label}
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* CHECKS: application status and certificate, both asked from TRIS; continues the documents above on the same band */}
      {checks.length > 0 && (
        <section id="status" className="scroll-mt-16 bg-band">
          <div className={`mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-12 px-4 pb-16 ${checks.length > 1 ? "lg:grid-cols-2" : ""}`}>
            <NextIntlClientProvider messages={{ status: messages.status, certCheck: messages.certCheck }}>
              {checks.map((c) => (
                <div key={c.title} className="max-w-[38rem]">
                  <h2 className="text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{c.title}</h2>
                  <p className="mb-6 mt-3 leading-relaxed text-ink-soft sm:text-lg lg:min-h-[4.9em]">{c.text}</p>
                  {c.form}
                </div>
              ))}
            </NextIntlClientProvider>
          </div>
        </section>
      )}

      {/* TEAM PREVIEW */}
      {staff.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-4 py-16">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading eyebrow={t("teamSubtitle")} title={t("teamTitle")} />
              <Link href="/team" className="text-sm font-semibold text-primary hover:underline">
                {tc("viewAll")} →
              </Link>
            </div>
          </Reveal>
          <div className="snap-row mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {staff.map((s, i) => {
              const tr = s.translations[0];
              if (!tr) return null;
              return (
                <Reveal key={s.id} delay={i * 70}>
                  <StaffCard
                    slug={s.slug}
                    name={tr.name}
                    position={tr.position}
                    photoUrl={s.photoUrl}
                    department={deptLabel(s.department)}
                  />
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* LATEST NEWS */}
      {news.length > 0 && (
        <section className="bg-band">
          <div className="mx-auto max-w-[1200px] px-4 py-16">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <SectionHeading eyebrow={t("newsSubtitle")} title={t("newsTitle")} />
                <Link href="/news" className="text-sm font-semibold text-primary hover:underline">
                  {tc("viewAll")} →
                </Link>
              </div>
            </Reveal>
            <div className="snap-row mt-8 grid gap-5 md:grid-cols-3">
              {news.map((n, i) => {
                const tr = n.translations[0];
                if (!tr) return null;
                return (
                  <Reveal key={n.id} delay={i * 80}>
                    <NewsCard
                      slug={n.slug}
                      title={tr.title}
                      summary={tr.summary}
                      imageUrl={n.imageUrl}
                      date={n.publishedAt ? dateFmt.format(n.publishedAt) : ""}
                      readMoreLabel={tc("readMore")}
                    />
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* PARTNERS: one row of logos drifting left */}
      {partners.length > 0 && (
        <section>
          <div className="mx-auto max-w-[1200px] px-4 py-16">
            <Reveal>
              <div className="text-center">
                <p className="eyebrow mb-2">{t("partnersSubtitle")}</p>
                <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("partnersTitle")}</h2>
              </div>
            </Reveal>
            <div className="mt-10">
              <PartnerMarquee
                partners={partners
                  .map((p) => ({
                    id: p.id,
                    name: p.translations[0]?.name ?? "",
                    logoUrl: p.logoUrl,
                    websiteUrl: p.websiteUrl,
                  }))
                  .filter((p) => p.name)}
              />
            </div>
          </div>
        </section>
      )}

      {/* APPLY: submit certification application via official government portals */}
      <section className="guilloche-soft bg-night">
        <div className="mx-auto max-w-[1200px] px-4 py-16">
          <Reveal>
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{t("applyTitle")}</h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">{t("applyText")}</p>
            </div>
          </Reveal>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="https://singlewindow.uz/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-card bg-white px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-band"
            >
              {t("applySingleWindow")} ↗
            </a>
            <a
              href="https://tris.uz/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-card border border-white/40 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              {t("applyTris")} ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
