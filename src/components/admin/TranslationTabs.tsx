"use client";

import { useState } from "react";
import { adminMessages, type AdminLocale } from "@/i18n/admin";
import { locales, requiredLocales } from "@/i18n/routing";

/**
 * Tabbed translation editor. All locales' fields stay mounted (hidden, not
 * unmounted) so every value submits with the form. Chinese is optional.
 */
export default function TranslationTabs({
  adminLocale,
  render,
}: {
  adminLocale: AdminLocale;
  render: (locale: string) => React.ReactNode;
}) {
  const [active, setActive] = useState<string>(locales[0]);
  const t = adminMessages[adminLocale];
  const isOptional = (l: string) => !(requiredLocales as readonly string[]).includes(l);

  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-line" role="tablist">
        {locales.map((l) => (
          <button
            key={l}
            type="button"
            role="tab"
            aria-selected={active === l}
            onClick={() => setActive(l)}
            className={`-mb-px rounded-t-[6px] border px-4 py-2 text-sm font-semibold transition-colors ${
              active === l
                ? "border-line border-b-white bg-white text-primary"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t.languageNames[l]}
            {isOptional(l) && <span className="ml-1.5 font-normal text-ink-soft">({t.common.optional})</span>}
          </button>
        ))}
      </div>
      {locales.map((l) => (
        <div key={l} hidden={active !== l} lang={l === "zh" ? "zh-Hans" : undefined} className="rounded-b-card border border-t-0 border-line bg-white p-5">
          {isOptional(l) && <p className="mb-4 text-sm leading-relaxed text-ink-soft">{t.common.optionalLanguageHint}</p>}
          {render(l)}
        </div>
      ))}
    </div>
  );
}
