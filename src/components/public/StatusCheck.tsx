"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";
import { TRIS_PAGE, askStatus, loadCheck, type Answer, type Check } from "@/lib/tris";

const inputCls =
  "w-full rounded-card border border-line bg-paper px-4 py-3 text-base text-ink outline-none transition-colors focus:border-primary";
const labelCls = "mb-1.5 block text-sm font-semibold";

/**
 * Application number and the sum from the picture; the answer comes from TRIS (see lib/tris.ts).
 * `later`: the picture is asked for only when the visitor turns to the form (home page).
 */
export default function StatusCheck({ later = false }: { later?: boolean }) {
  const t = useTranslations("status");
  const locale = useLocale();
  const [check, setCheck] = useState<Check | null | undefined>(undefined); // undefined: still loading
  const [open, setOpen] = useState(!later);
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState<(Answer & { number: string }) | null>(null);

  const renew = async () => {
    setCode("");
    setCheck(await loadCheck());
  };
  useEffect(() => {
    if (!open) return;
    let gone = false;
    loadCheck().then((next) => !gone && setCheck(next));
    return () => {
      gone = true;
    };
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!check || pending) return;
    setPending(true);
    const asked = number.replace(/\s/g, "");
    setAnswer({ ...(await askStatus(asked, code.trim(), check.key, locale)), number: asked });
    await renew(); // TRIS takes each picture once
    setPending(false);
  };

  const elsewhere = (
    <p className="mt-2 leading-relaxed">
      <a href={TRIS_PAGE} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
        {t("official")} ↗
      </a>{" "}
      {t("or")}{" "}
      <a href={PHONE_MAIN_TEL} className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">
        {PHONE_MAIN}
      </a>
    </p>
  );
  const stages = answer && "stages" in answer ? answer.stages : null;
  const now = stages?.find((s) => s.current);

  return (
    <>
      <form onSubmit={submit} onFocus={() => setOpen(true)} className="card p-5 sm:p-7">
        <label className="block">
          <span className={labelCls}>{t("number")}</span>
          <input name="number" required maxLength={40} inputMode="numeric" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} aria-describedby="status-hint" className={inputCls} />
        </label>
        <p id="status-hint" className="mt-1.5 text-sm text-ink-soft">{t("numberHint")}</p>

        {!open ? null : check === null ? (
          <div role="alert" className="mt-5">
            <p>{t("offline")}</p>
            {elsewhere}
          </div>
        ) : (
          <div className="mt-5">
            <label htmlFor="status-code" className={labelCls}>{t("code")}</label>
            <div className="flex gap-2">
              <div className="h-[54px] min-w-0 flex-1 rounded-card border border-line bg-white p-1">
                {/* a data: picture from TRIS, new on every request: nothing for next/image to optimise */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {check && <img src={check.img} alt={t("picture")} className="h-full w-full" />}
              </div>
              <button type="button" onClick={renew} aria-label={t("renew")} title={t("renew")} className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-card border border-line text-primary transition-colors hover:bg-primary hover:text-white">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
                </svg>
              </button>
            </div>
            <input id="status-code" name="code" required maxLength={10} inputMode="numeric" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} mt-2 sm:max-w-[240px]`} />
          </div>
        )}

        <button type="submit" disabled={(open && !check) || pending} className="btn-press mt-6 w-full rounded-card bg-primary px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-primary-bright disabled:opacity-60 sm:w-auto">
          {pending ? t("asking") : t("show")}
        </button>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("privacy")}</p>
      </form>

      <div aria-live="polite">
        {answer && "error" in answer && (
          <div className="card mt-5 p-5 sm:p-7">
            <p className="font-semibold">{t(answer.error)}</p>
            {answer.error !== "codeError" && elsewhere}
          </div>
        )}
        {stages && (
          <section className="card mt-5 p-5 sm:p-7">
            <h2 className="text-sm font-semibold text-ink-soft">{t("result", { number: answer!.number })}</h2>
            {now && <p className="mt-1 text-2xl font-bold leading-snug">{now.name}</p>}
            <ol className="mt-6">
              {stages.map((s, i) => (
                <li key={i} aria-current={s.current ? "step" : undefined} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < stages.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[13px] top-7 w-0.5 ${s.done && !s.current ? "bg-primary" : "bg-line"}`} />}
                  <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${s.current ? "border-primary bg-paper" : s.done ? "border-primary bg-primary text-white" : "border-line bg-paper"}`}>
                    {s.current ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                    ) : (
                      s.done && (
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3.5 8.5l3 3 6-7" />
                        </svg>
                      )
                    )}
                  </span>
                  <span className={`pt-0.5 leading-snug ${s.current ? "font-bold" : s.done ? "" : "text-ink-soft"}`}>
                    {s.name}
                    <span className="sr-only">: {t(s.current ? "stageNow" : s.done ? "stageDone" : "stageNext")}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm leading-relaxed text-ink-soft">
              {t("source")}{" "}
              <a href={PHONE_MAIN_TEL} className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">
                {PHONE_MAIN}
              </a>
            </p>
          </section>
        )}
      </div>
    </>
  );
}
