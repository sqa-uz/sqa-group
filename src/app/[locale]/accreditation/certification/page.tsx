import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { certificateDate } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import { ACCREDITATION } from "@/lib/company";
import { guardPage } from "@/lib/pageSettings";
import { pageMetadata } from "@/lib/seo";
import AccreditationTabs from "@/components/public/AccreditationTabs";
import ApplySection from "@/components/public/ApplySection";
import DocDownload from "@/components/public/DocDownload";
import Reveal from "@/components/public/Reveal";

const CERTIFICATE = "/documents/sqa-certification-body-certificate.pdf";
const SCOPE = "/documents/sqa-certification-body-scope.pdf";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "accreditation" });
  return pageMetadata(locale, "/accreditation/certification", { title: t("certMeta"), description: t("certIntro") });
}

/** The certification body: accreditation certificate, scope, impartiality and the steps of certification. */
export default async function AccredCertPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("accreditation-certification");
  const t = await getTranslations("accreditation");
  const ta = await getTranslations("about");

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-14 pt-6">
      <AccreditationTabs active="certification" />
      <Reveal>
        <p className="eyebrow mb-2">{ACCREDITATION.body} · O&apos;z DSt ISO/IEC 17065:2015</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("certTitle")}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{t("certIntro")}</p>
        <Link
          href="/structure#organ"
          className="mt-4 inline-flex items-center gap-1.5 rounded-card border border-line bg-band px-3 py-2 text-sm font-semibold text-primary transition-colors hover:border-primary"
        >
          {t("structureLink")}
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M8 5l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </Reveal>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-12">
          <Reveal>
            <section id="scope" className="scroll-mt-32">
              <h2 className="text-2xl font-bold tracking-tight">{t("scopeTitle")}</h2>
              <p className="mt-3 leading-relaxed text-ink-soft">{t("scopeText")}</p>
              {/* phones have no PDF viewer inside a page: they get the two buttons only */}
              <div className="mt-5 hidden overflow-hidden rounded-card border border-line bg-band md:block">
                <iframe src={`${SCOPE}#view=FitH`} title={t("scopeTitle")} loading="lazy" className="h-[68vh] max-h-[760px] min-h-[440px] w-full" />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <DocDownload href={SCOPE} label={t("downloadScope")} />
                <Link href="/what-we-certify" className="text-sm font-semibold text-primary hover:underline">
                  {ta("groupsLink")} →
                </Link>
              </div>
            </section>
          </Reveal>
          <Reveal>
            <section>
              <h2 className="text-2xl font-bold tracking-tight">{t("processTitle")}</h2>
              <ol className="mt-5 space-y-3">
                {(["step1", "step2", "step3", "step4", "step5"] as const).map((k, i) => (
                  <li key={k} className="flex items-start gap-4 rounded-card border border-line bg-paper p-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-primary text-sm font-bold text-white">{i + 1}</span>
                    <span className="pt-1 text-[15px] font-medium text-ink">{t(k)}</span>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>
          <Reveal>
            <section>
              <h2 className="text-2xl font-bold tracking-tight">{t("impartialityTitle")}</h2>
              <p className="mt-3 leading-relaxed text-ink-soft">{t("impartialityText")}</p>
            </section>
          </Reveal>
        </div>

        {/* the certificate stays in view next to the long scope */}
        <Reveal delay={100} className="order-first lg:order-none">
          <aside className="card overflow-hidden lg:sticky lg:top-32">
            <a href={CERTIFICATE} target="_blank" rel="noopener noreferrer" className="block bg-white">
              <Image
                src="/images/certificates/certification-body-2025.jpeg"
                alt={ACCREDITATION.body}
                width={500}
                height={690}
                sizes="(max-width: 1024px) 100vw, 480px"
                className="mx-auto w-full max-w-sm object-contain lg:max-w-none"
              />
            </a>
            <div className="border-t border-line p-6">
              <p className="font-bold text-ink">{t("validUntil", { date: certificateDate("11.01.2027", locale) })}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {t("verifyText")}{" "}
                <a href="https://akkred.uz" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
                  akkred.uz
                </a>
              </p>
              <a
                href={CERTIFICATE}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press mt-5 inline-block rounded-card bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-bright"
              >
                {t("downloadCert")}
              </a>
            </div>
          </aside>
        </Reveal>
      </div>

      <ApplySection defaultService="certification" />
    </div>
  );
}
