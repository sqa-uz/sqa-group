import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import StatusCheck from "@/components/public/StatusCheck";
import { guardPage } from "@/lib/pageSettings";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "status" });
  return pageMetadata(locale, "/status", { title: t("title"), description: t("intro") });
}

export default async function StatusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("status");
  const t = await getTranslations("status");
  return (
    <div className="mx-auto max-w-[760px] px-4 py-14">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mb-8 mt-4 text-lg leading-relaxed text-ink-soft">{t("intro")}</p>
      <NextIntlClientProvider messages={{ status: (await getMessages()).status }}>
        <StatusCheck />
      </NextIntlClientProvider>
    </div>
  );
}
