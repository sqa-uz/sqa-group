import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import ExportGlobe, { type Market } from "@/components/public/ExportGlobe";
import LearnChevron from "@/components/public/LearnChevron";
import Reveal from "@/components/public/Reveal";

/** Documents for foreign markets: a globe with the USA, Europe and China, and what each of them asks for. */
export default async function ExportSection({ canApply = true }: { canApply?: boolean }) {
  const t = await getTranslations("export");
  return (
    <section id="export" className="scroll-mt-16 overflow-hidden bg-night text-white">
      <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-16 sm:pb-20 sm:pt-20">
        <Reveal className="text-center">
          <h2 className="text-balance text-[clamp(1.25rem,6.1vw,1.5rem)] font-bold leading-tight tracking-tight sm:text-4xl">{t("title")}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-balance leading-relaxed text-white/90 sm:text-lg">{t("text")}</p>
        </Reveal>
        <ExportGlobe markets={t.raw("markets") as Market[]} origin={t("origin")} />
        {canApply && (
          <div className="mt-8 flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
            <p className="max-w-2xl text-balance leading-relaxed text-white/90">{t("hint")}</p>
            <Link
              href={{ pathname: "/apply", query: { service: "export" } }}
              className="t-learn btn-press inline-flex min-h-13 items-center gap-2 rounded-card bg-white px-6 py-2.5 text-base md:shrink-0 font-semibold text-night"
            >
              {t("cta")} <LearnChevron size={16} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
