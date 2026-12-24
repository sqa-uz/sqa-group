import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import ExportGlobe from "@/components/public/ExportGlobe";
import LearnChevron from "@/components/public/LearnChevron";
import Reveal from "@/components/public/Reveal";
import type { MarketId } from "@/lib/globe";

/** Export to the USA, Europe and China: a globe with the three markets and an offer to help with the documents. */
export default async function ExportSection({ canApply = true }: { canApply?: boolean }) {
  const t = await getTranslations("export");
  return (
    <section id="export" className="scroll-mt-16 overflow-hidden bg-night text-white">
      <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-16 sm:pb-20 sm:pt-20">
        <Reveal className="text-center">
          <h2 className="text-balance text-[clamp(1.25rem,6.1vw,1.5rem)] font-bold leading-tight tracking-tight sm:text-4xl">{t("title")}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-balance leading-relaxed text-white/90 sm:text-lg">{t("text")}</p>
        </Reveal>
        <ExportGlobe names={t.raw("places") as Record<MarketId | "home", string>} />
        <div className="relative flex flex-col items-start gap-6 bg-paper px-5 py-7 text-ink sm:px-10 sm:py-9 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div>
            <p className="text-balance text-xl font-bold leading-snug tracking-tight sm:text-2xl">{t("help")}</p>
            <p className="mt-2 text-balance leading-relaxed text-ink-soft">{t("hint")}</p>
          </div>
          {canApply && (
            <Link
              href={{ pathname: "/apply", query: { service: "export" } }}
              className="t-learn btn-press inline-flex min-h-13 items-center gap-2 rounded-card bg-primary px-4 py-2.5 text-[15px] font-semibold sm:px-6 sm:text-base text-white hover:bg-primary-bright lg:shrink-0"
            >
              {t("cta")} <LearnChevron size={16} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
