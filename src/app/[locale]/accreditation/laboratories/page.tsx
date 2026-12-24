import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { certificateDate } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import { LABS } from "@/lib/labs";
import { guardPage } from "@/lib/pageSettings";
import { pageMetadata } from "@/lib/seo";
import AccreditationTabs from "@/components/public/AccreditationTabs";
import ApplySection from "@/components/public/ApplySection";
import DocDownload from "@/components/public/DocDownload";
import Reveal from "@/components/public/Reveal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "accreditation" });
  return pageMetadata(locale, "/accreditation/laboratories", { title: t("labMeta"), description: t("labIntro") });
}

/** Both testing laboratories on one page: certificate, scope, what each one does. */
export default async function AccredLabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("accreditation-laboratories");
  const t = await getTranslations("accreditation");

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-14 pt-6">
      <AccreditationTabs active="laboratories" />
      <Reveal>
        <p className="eyebrow mb-2">O&apos;z DSt ISO/IEC 17025:2019</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("labTitle")}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{t("labIntro")}</p>
      </Reveal>

      <div className="mt-10 space-y-6">
        {LABS.map((lab) => (
          <Reveal key={lab.slug}>
            <section id={lab.slug} className="card grid scroll-mt-32 overflow-hidden md:grid-cols-[250px_1fr] lg:grid-cols-[250px_1fr_34%]">
              <a
                href={lab.certificate.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t("downloadCert")}: ${lab.code}`}
                className="relative order-2 min-h-[330px] border-t border-line bg-white md:order-none md:border-r md:border-t-0"
              >
                <Image src={lab.certificate.img} alt="" fill sizes="(max-width: 768px) 100vw, 250px" className="object-contain p-4" />
              </a>
              <div className="order-1 flex flex-col p-6 sm:p-8 md:order-none">
                <p className="text-sm font-bold text-ink-soft">{lab.code}</p>
                <h2 className="mt-1.5 text-2xl font-bold leading-tight tracking-tight text-ink">{t(lab.title)}</h2>
                <p className="mt-3 leading-relaxed text-ink-soft">{t(lab.text)}</p>
                <p className="mt-4 text-sm font-bold text-ink">{t("validUntil", { date: certificateDate(lab.validUntil, locale) })}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                  <a
                    href={lab.certificate.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press inline-block rounded-card bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-bright"
                  >
                    {t("downloadCert")}
                  </a>
                  <DocDownload href={lab.scope} label={t("labScope")} />
                </div>
                <Link href={lab.structure} className="mt-4 self-start text-sm font-semibold text-primary hover:underline">
                  {t("structureLink")} →
                </Link>
              </div>
              <div className="relative hidden min-h-[330px] lg:block">
                <Image src={lab.photo} alt="" fill sizes="400px" className="object-cover" />
              </div>
            </section>
          </Reveal>
        ))}
      </div>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <Reveal>
          <h2 className="text-2xl font-bold tracking-tight">{t("whyTitle")}</h2>
          <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {(["why1", "why2", "why3", "why4"] as const).map((k) => (
              <li key={k} className="flex items-start gap-3 text-[15px] font-medium text-ink">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-0.5 shrink-0 text-primary">
                  <circle cx="10" cy="10" r="9" stroke="currentColor" strokeOpacity="0.3" />
                  <path d="M6.5 10.5l2.5 2.5 4.5-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t(k)}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={80}>
          <h2 className="text-2xl font-bold tracking-tight">{t("verifyTitle")}</h2>
          <p className="mt-3 leading-relaxed text-ink-soft">
            {t("verifyText")}{" "}
            <a href="https://akkred.uz" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
              akkred.uz
            </a>
          </p>
        </Reveal>
      </div>

      <ApplySection defaultService="testing" />
    </div>
  );
}
