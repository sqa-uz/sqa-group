import { getTranslations, setRequestLocale } from "next-intl/server";
import Reveal from "@/components/public/Reveal";
import { pageMetadata } from "@/lib/seo";

type Section = { title: string; text?: string; items?: string[] };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return pageMetadata(locale, "/privacy", { title: t("title"), description: t("intro") });
}

/** Personal data policy (Law ZRU-547). Always on: it is not in the admin page-toggle registry. */
export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as Section[];

  return (
    <div className="mx-auto max-w-[900px] px-4 py-14">
      <Reveal>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">{t("intro")}</p>
        <p className="mt-3 text-sm font-semibold text-ink-soft">{t("edition")}</p>
      </Reveal>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-bold">{s.title}</h2>
            {s.text && <p className="mt-3 leading-relaxed text-ink-soft">{s.text}</p>}
            {s.items && (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
