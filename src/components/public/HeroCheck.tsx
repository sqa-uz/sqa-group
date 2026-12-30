"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ScopeNames } from "@/lib/scopeSearch";
import { useSearchText } from "@/lib/useSearchText";
import Seal from "./Seal";

type Scope = typeof import("@/lib/scopeSearch") & { names?: ScopeNames };
type Chip = { code: string; label: string };
const SHOWN = 3;

/** Types the popular searches into the empty field's placeholder, one after another. */
function useTypedPlaceholder(input: React.RefObject<HTMLInputElement | null>, samples: string[], fallback: string) {
  const list = samples.join("|");
  useEffect(() => {
    const el = input.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = list.split("|");
    let word = 0;
    let len = 0;
    let dir = 1;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      let wait = dir > 0 ? 70 : 28;
      if (document.activeElement === el || el.value) {
        if (el.placeholder !== fallback) el.placeholder = fallback;
        len = 0;
        dir = 1;
        wait = 600;
      } else {
        len += dir;
        el.placeholder = words[word].slice(0, len) || "\u200b";
        if (len >= words[word].length) {
          dir = -1;
          wait = 1900;
        } else if (len <= 0) {
          dir = 1;
          word = (word + 1) % words.length;
          wait = 350;
        }
      }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 2200);
    return () => clearTimeout(timer);
  }, [input, list, fallback]);
}

/** The scope list; on the Chinese site also the Chinese names of the products. */
async function loadScope(locale: string): Promise<Scope> {
  const [scope, names] = await Promise.all([
    import("@/lib/scopeSearch"),
    locale === "zh" ? import("@/data/certification-scope.zh.json") : undefined,
  ]);
  return { ...scope, names: names?.default as ScopeNames | undefined };
}

/**
 * Hero instrument: type an HS code or a product name and see at once whether it is in
 * the accreditation scope. The 78 KB scope file loads on first contact with the panel.
 * Without JavaScript the form still opens the full search page.
 */
export default function HeroCheck({
  action,
  chips,
  popular,
  showAll,
  canApply,
}: {
  action: string;
  chips: Chip[];
  popular: string;
  showAll: string;
  canApply: boolean;
}) {
  const t = useTranslations("products");
  const tn = useTranslations("nav");
  const input = useRef<HTMLInputElement>(null);
  const locale = useLocale();
  const { query, fill, field } = useSearchText();
  const [scope, setScope] = useState<Scope | null>(null);
  useTypedPlaceholder(input, chips.map((c) => `${c.code} — ${c.label}`), t("searchPlaceholder"));

  const load = () => {
    if (!scope) loadScope(locale).then(setScope).catch(() => {});
  };
  const pick = (code: string) => {
    load();
    fill(code);
  };

  const q = query.trim();
  const result = scope && q.length >= 2 ? scope.search(q, scope.names) : null;
  const items = result?.items ?? [];
  const near = result?.mode === "code" && !result.exact;
  const hit = items.length > 0 && !near;
  const prefix = result?.mode === "code" ? result.prefix : "";

  const status = !result
    ? ""
    : items.length === 0
      ? result.mode === "code"
        ? t("codeNone", { code: result.digits })
        : t("emptyTitle")
      : result.mode === "code"
        ? result.exact
          ? t("codeFound", { count: items.length, code: result.digits })
          : t("codeNear", { count: items.length, digits: result.prefix.length, prefix: result.prefix })
        : t("countFound", { count: items.length, total: scope!.ITEMS.length });

  return (
    <div data-ledge="13" className="hero-check rounded-card bg-paper p-5 text-ink sm:p-6" onPointerEnter={load}>
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">{t("homeTitle")}</h2>
        <Seal on={hit} />
      </div>

      <form action={action} method="get" role="search" className="mt-4 flex gap-2">
        <label htmlFor="home-scope-q" className="sr-only">
          {t("searchLabel")}
        </label>
        <input
          ref={input}
          id="home-scope-q"
          name="q"
          type="search"
          autoComplete="off"
          {...field}
          onFocus={load}
          onChange={(e) => {
            load();
            field.onChange(e);
          }}
          placeholder={t("searchPlaceholder")}
          className="h-13 min-w-0 flex-1 rounded-card border border-ink-soft/50 bg-paper px-4 text-base text-ink transition-colors placeholder:text-ink-soft focus:border-primary"
        />
        <button type="submit" className="btn-press h-13 shrink-0 rounded-card bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-bright">
          {t("homeButton")}
        </button>
      </form>

      <p className="mt-3 min-h-10 text-sm leading-snug text-ink-soft" aria-live="polite">
        {status || t("homeText")}
      </p>

      {/* fixed height: the page below never jumps while typing */}
      <div className="mt-2 h-[13.5rem] sm:h-[12.25rem]">
        {items.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {items.slice(0, SHOWN).map((item, i) => {
              const code = (prefix && item.codes.find((c) => c.startsWith(prefix))) || item.codes[0];
              return (
                <li key={item.n} className="check-row flex h-[3.25rem] items-center gap-3 text-sm" style={{ "--i": i } as React.CSSProperties}>
                  <span className="shrink-0 font-semibold tabular-nums">
                    <mark className="bg-transparent text-primary">{code.slice(0, prefix.length || 4)}</mark>
                    {code.slice(prefix.length || 4)}
                  </span>
                  <span className="line-clamp-2 leading-snug text-ink-soft">{scope?.names?.[item.n]?.[0] ?? item.name}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div>
            <p className="mb-2 text-sm font-semibold">{popular}</p>
            <ul className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => pick(c.code)}
                    className="btn-press rounded-card border border-line bg-band px-3 py-2 text-sm text-ink hover:border-primary hover:text-primary"
                  >
                    {c.label} <span className="ml-1 tabular-nums text-ink-soft">{c.code}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {items.length > 0 && (
          <div className="mt-3 flex items-center gap-5 text-sm font-semibold">
            {hit && canApply && (
              <Link href="/apply" className="text-primary underline-offset-4 hover:underline">
                {tn("apply")} →
              </Link>
            )}
            <Link href={{ pathname: "/what-we-certify", query: { q } }} className="text-ink-soft underline-offset-4 hover:text-primary hover:underline">
              {showAll} ({items.length})
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
