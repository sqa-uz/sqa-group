import Image from "next/image";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { getDisabledPageKeys } from "@/lib/pageSettings";
import AccreditationRibbon from "@/components/public/AccreditationRibbon";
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
import BeyondServices from "@/components/public/BeyondServices";
import ExportSection from "@/components/public/ExportSection";
import CertificateCheck from "@/components/public/CertificateCheck";
import StatusCheck from "@/components/public/StatusCheck";
import StepsTimeline from "@/components/public/StepsTimeline";
import { ITEMS } from "@/lib/scopeSearch";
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
  { q: "трубы", zh: "管", icon: "M3 9h13a5 5 0 0 1 5 5v1M3 15h11a1 1 0 0 1 1 1v5M3 7v10M21 15h-4v6" },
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
    icon: "M6 3h9l4 4v14H6zM15 3v4h4M9 13l2 2 4-4",
    pdfs: [{ href: "/documents/sqa-certification-body-scope.pdf", label: "O'ZAK.MS.0052" }],
  },
  {
    href: "/accreditation/laboratories",
    title: "accredLabTitle",
    teaser: "accredLabTeaser",
    icon: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 14h9",
    pdfs: [
      { href: "/documents/sqa-laboratory-scope.pdf", label: "O'ZAK.SL.0162" },
      { href: "/documents/sqa-s-lab-scope.pdf", label: "O'ZAK.SL.0437" },
    ],
  },
  {
    href: "/accreditation/schemes",
    title: "schemesTitle",
    teaser: "schemesTeaser",
    icon: "M4 5h6v5H4zM14 14h6v5h-6zM7 10v3a2 2 0 0 0 2 2h5M14 5h6v5h-6zM17 10v4",
    pdfs: [],
  },
  {
    href: "/financing",
    title: "financingTitle",
    teaser: "financingTeaser",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.5 9a2.5 2 0 0 0-2.5-1.5c-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2-1 2-2.5 2a2.5 2 0 0 1-2.5-1.5M12 6v1.5M12 16.5V18",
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
            <h1 className="t-stagger-line t-stagger-line--1 text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              {t("heroTitle")}
            </h1>
            <p className="t-stagger-line t-stagger-line--2 mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {t("heroText")}
            </p>
            {!disabledPages.includes("apply") && (
              <div className="t-stagger-line t-stagger-line--3 mt-8">
                <Link href="/apply" className="t-learn btn-press inline-flex h-13 items-center gap-2 rounded-card bg-white px-7 text-base font-semibold text-night">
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
      <section className="mx-auto max-w-[1200px] px-4 py-16">
        <Reveal>
          <SectionHeading eyebrow={t("servicesSubtitle")} title={t("servicesTitle")} />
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
                <p className="text-[11px] font-bold tracking-wide text-white/75">
                  {units[0]?.code} · {units[0]?.valid}
                </p>
                <h3 className="mt-2 text-2xl font-bold sm:text-3xl">{t("certBodyCardTitle")}</h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">{t("certBodyCardText")}</p>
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
              <Link href={c.href} className="t-learn card card-hover group grid h-full overflow-hidden sm:grid-cols-[40%_1fr]">
                <div className="relative aspect-[16/9] overflow-hidden sm:aspect-auto sm:min-h-[200px]">
                  <Image
                    src={c.img}
                    alt={c.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 240px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-[2px] bg-white px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary">
                    ISO/IEC 17025
                  </span>
                </div>
                <div className="flex flex-col p-5">
                  <p className="text-[11px] font-bold tracking-wide text-ink-soft">{c.unit?.code}</p>
                  <h3 className="mt-1.5 text-balance text-lg font-bold text-ink group-hover:text-primary">{c.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{c.text}</p>
                  <p className="mt-3 text-xs font-semibold text-primary">{c.unit?.valid}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-primary">
                    {tc("readMore")} <LearnChevron />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* BEYOND: management systems, conformity mark */}
      <section className="mx-auto max-w-[1200px] px-4 py-16">
        <BeyondServices without="export" />
      </section>

      {/* HOW CERTIFICATION WORKS: the rail fills as you scroll */}
      <section className="bg-band">
        <div className="mx-auto max-w-[1200px] px-4 py-16">
          <Reveal>
            <SectionHeading eyebrow={ta("stepsEyebrow")} title={ta("stepsTitle")} />
          </Reveal>
          <StepsTimeline steps={steps} />
        </div>
      </section>

      {/* PRODUCT GROUPS: each group opens the scope search */}
      {!disabledPages.includes("what-we-certify") && (
        <section>
          <div className="mx-auto max-w-[1200px] px-4 py-16">
            <Reveal>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">{ta("groupsEyebrow")}</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{ta("groupsTitle")}</h2>
              <p className="mt-3 max-w-2xl text-ink-soft">{ta("groupsText")}</p>
            </Reveal>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {groups.map((g, i) => (
                <li key={g}>
                  <Reveal delay={(i % 4) * 50} className="h-full">
                    <Link
                      href={{ pathname: "/what-we-certify", query: { q: GROUP_LINKS[i]?.[locale === "zh" ? "zh" : "q"] ?? "" } }}
                      className="group flex h-full items-start gap-3 card card-hover p-4"
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="draw-icon mt-0.5 shrink-0 text-primary">
                        <path pathLength={1} d={GROUP_LINKS[i]?.icon ?? ""} />
                      </svg>
                      <span className="min-w-0 text-sm font-medium leading-snug text-ink [overflow-wrap:anywhere]">{g}</span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
            <Link href="/what-we-certify" className="btn-press mt-8 inline-block rounded-card border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
              {ta("groupsLink")} →
            </Link>
          </div>
        </section>
      )}

      {/* CERTIFICATES: tilt like a hologram under the pointer; scopes, schemes and financing below */}
      <section className="bg-band">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-16 lg:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <SectionHeading eyebrow={t("certificatesSubtitle")} title={t("certificatesTitle")} />
          <p className="mt-3 text-ink-soft">{t("certificatesText")}</p>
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
                    <Image src={c.src} alt={c.caption} fill sizes="(max-width: 1024px) 33vw, 240px" className="object-contain p-2" />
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
            <h3 className="mb-4 text-lg font-bold">{t("docsTitle")}</h3>
            <ul className="card divide-y divide-line">
              {DOC_ROWS.map((r) => (
                <li key={r.href} className="t-learn group relative flex items-start gap-4 p-5 transition-colors hover:bg-band/60 sm:items-center">
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-card bg-band text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d={r.icon} />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={r.href} className="font-bold text-ink after:absolute after:inset-0 group-hover:text-primary">
                      {t(r.title)}
                    </Link>
                    <p className="mt-0.5 text-sm text-ink-soft">{t(r.teaser)}</p>
                    {r.pdfs.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {r.pdfs.map((f) => (
                          <a
                            key={f.href}
                            href={f.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative z-10 inline-flex items-center gap-1.5 rounded-[2px] border border-line bg-paper px-2 py-1 text-[11px] font-bold tracking-wide text-ink-soft transition-colors hover:border-primary hover:text-primary"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                            </svg>
                            PDF · {f.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="hidden text-ink-soft group-hover:text-primary sm:block">
                    <LearnChevron size={18} />
                  </span>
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
