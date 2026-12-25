"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import TrisForm, { inputCls, labelCls } from "@/components/public/TrisForm";
import { PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";
import { TRIS_STATUS_PAGE, askStatus, type Status } from "@/lib/tris";

/** Which stage a certification application has reached. */
export default function StatusCheck({ later }: { later?: boolean }) {
  const t = useTranslations("status");
  const locale = useLocale();
  const [number, setNumber] = useState("");

  const result = ({ stages, number: asked }: Status) => {
    const now = stages.find((s) => s.current);
    return (
      <>
      <h2 className="text-sm font-semibold text-ink-soft">{t("result", { number: asked })}</h2>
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
      </>
    );
  };

  return (
    <TrisForm
      later={later}
      show={t("show")}
      notFound={t("notFound")}
      page={TRIS_STATUS_PAGE}
      ask={(code, key) => askStatus(number, code, key, locale)}
      result={result}
      fields={
        <>
          <label className="block">
            <span className={labelCls}>{t("number")}</span>
            <input name="number" required maxLength={40} inputMode="numeric" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} aria-describedby="status-hint" className={inputCls} />
          </label>
          <p id="status-hint" className="mt-1.5 text-sm text-ink-soft">{t("numberHint")}</p>
        </>
      }
    />
  );
}
