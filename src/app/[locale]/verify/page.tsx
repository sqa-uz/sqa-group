import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import CertificateCheck from "@/components/public/CertificateCheck";
import Reveal from "@/components/public/Reveal";
import { guardPage } from "@/lib/pageSettings";
import { pageMetadata } from "@/lib/seo";
import { COMPANY, PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";

/** Uzbek Agency for Technical Regulation: state registers, suspended and cancelled certificates. */
const REGISTRY_URL = (locale: string) => `https://gov.uz/${locale}/standart/activity_page/sertifikatlashtirish_`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "verify" });
  return pageMetadata(locale, "/verify", { title: t("title"), description: t("intro") });
}

export default async function VerifyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("verify");
  const t = await getTranslations("verify");
  const tcc = await getTranslations("certCheck");
  const messages = await getMessages();
  const mailto = `mailto:${COMPANY.email}?subject=${encodeURIComponent(t("askSubject"))}`;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-14">
      <Reveal>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-soft">{t("intro")}</p>
      </Reveal>

      <section className="mt-10">
        <h2 className="text-xl font-bold">{tcc("title")}</h2>
        <p className="mb-5 mt-2 leading-relaxed text-ink-soft">{tcc("intro")}</p>
        <NextIntlClientProvider messages={{ certCheck: messages.certCheck, status: messages.status }}>
          <CertificateCheck />
        </NextIntlClientProvider>
      </section>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Reveal>
          <section className="card flex h-full flex-col p-6">
            <h2 className="text-xl font-bold">{t("askTitle")}</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{t("askText")}</p>
            <p className="mt-3 text-sm text-ink-soft">{t("need")}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5 text-sm">
              <a href={mailto} className="rounded-card bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-bright">
                {t("askEmail")}
              </a>
              <span className="text-ink-soft">{t("askPhone")}</span>
              <a href={PHONE_MAIN_TEL} className="font-semibold text-primary">
                {PHONE_MAIN}
              </a>
            </div>
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section className="card flex h-full flex-col p-6">
            <h2 className="text-xl font-bold">{t("registryTitle")}</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{t("registryText")}</p>
            <div className="mt-auto pt-5">
              <a
                href={REGISTRY_URL(locale)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-card border border-primary/40 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
              >
                {t("registryLink")} ↗
              </a>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
