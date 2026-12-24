import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Reveal from "@/components/public/Reveal";
import { guardPage } from "@/lib/pageSettings";
import { pageMetadata } from "@/lib/seo";
import { OFFER_PDF } from "@/lib/company";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rules" });
  return pageMetadata(locale, "/rules", { title: t("title"), description: t("intro") });
}

const BLOCKS = [
  { title: "rightsTitle", list: "rights" },
  { title: "dutiesTitle", list: "duties" },
  { title: "markTitle", list: "mark" },
  { title: "refsTitle", list: "refs" },
] as const;

/** Rights and duties of applicants, use of the conformity mark and of references (ISO/IEC 17065, 4.1.2–4.1.3, 4.6). */
export default async function RulesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await guardPage("rules");
  const t = await getTranslations("rules");
  const tn = await getTranslations("nav");

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-14">
      <Reveal>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">{t("intro")}</p>
        <p className="mt-3 text-sm font-semibold text-ink-soft">{t("edition")}</p>
      </Reveal>

      <div className="mt-10 grid gap-5">
        {BLOCKS.map((b, i) => (
          <Reveal key={b.title} delay={i * 60}>
            <section className="card border-l-4 border-l-primary p-6">
              <h2 className="text-xl font-bold">{t(b.title)}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
                {(t.raw(b.list) as string[]).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </Reveal>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
        <p className="w-full text-ink-soft">{t("noteText")}</p>
        <a href={OFFER_PDF} target="_blank" rel="noopener" className="rounded-card border border-primary/40 px-4 py-2 font-semibold text-primary hover:bg-primary hover:text-white">
          {tn("offerTitle")}
        </a>
        <Link href="/accreditation/schemes" className="rounded-card border border-line px-4 py-2 font-semibold text-ink hover:border-primary hover:text-primary">
          {tn("schemes")}
        </Link>
        <Link href="/appeals" className="rounded-card border border-line px-4 py-2 font-semibold text-ink hover:border-primary hover:text-primary">
          {tn("appeals")}
        </Link>
      </div>
    </div>
  );
}
