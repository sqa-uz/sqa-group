"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import PauseButton from "@/components/public/PauseButton";
import Winter from "@/components/public/Winter";
import { setFestivePaused, useFestivePaused } from "@/lib/festivePause";

/**
 * New Year on every page: one sheet of snow over the whole window, and a night strip with lamps and the greeting under the menu.
 * The home page has its own hero in place of the strip.
 */
export default function FestivePage({ greeting }: { greeting: string }) {
  const t = useTranslations("common");
  const paused = useFestivePaused();
  const home = usePathname() === "/";

  return (
    <>
      <Winter snow paused={paused} />
      {!home && (
        <section data-testid="festive-strip" aria-label={greeting} className="relative h-32 overflow-hidden bg-night text-white sm:h-36 print:hidden">
          <Winter paused={paused} />
          <div className="relative mx-auto flex h-full max-w-[1200px] items-end px-4 pb-8">
            <p className="hero-copy text-lg font-semibold text-[#ffe3b8] sm:text-2xl">{greeting}</p>
          </div>
          {/* the snow lies along the lower edge and runs into the page */}
          <div data-ledge="15" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5" />
          <PauseButton paused={paused} label={t(paused ? "snowPlay" : "snowPause")} onClick={() => setFestivePaused(!paused)} />
        </section>
      )}
    </>
  );
}
