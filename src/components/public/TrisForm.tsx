"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";
import { loadCheck, type Check, type Failure } from "@/lib/tris";

export const inputCls =
  "w-full rounded-card border border-line bg-paper px-4 py-3 text-base text-ink outline-none transition-colors focus:border-primary";
export const labelCls = "mb-1.5 block text-sm font-semibold";

type Props<A> = {
  /** the picture is asked for only when the visitor turns to the form (home page) */
  later?: boolean;
  fields: React.ReactNode;
  /** name of the button */
  show: string;
  notFound: string;
  /** the same check on the site of TRIS, for the time our form gets no answer */
  page: string;
  ask: (code: string, key: string) => Promise<A | Failure>;
  result: (answer: A) => React.ReactNode;
};

/** A question to TRIS: the given fields, the sum from its picture and the answer below (see lib/tris.ts). Texts: namespace "status". */
export default function TrisForm<A extends object>({ later = false, fields, show, notFound, page, ask, result }: Props<A>) {
  const t = useTranslations("status");
  const codeId = useId();
  const [check, setCheck] = useState<Check | null | undefined>(undefined); // undefined: still loading
  const [open, setOpen] = useState(!later);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState<A | Failure | null>(null);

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
    setAnswer(await ask(code.trim(), check.key));
    await renew(); // TRIS takes each picture once
    setPending(false);
  };

  const elsewhere = (
    <p className="mt-2 leading-relaxed">
      <a href={page} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
        {t("official")} ↗
      </a>{" "}
      {t("or")}{" "}
      <a href={PHONE_MAIN_TEL} className="whitespace-nowrap font-semibold text-primary underline underline-offset-4">
        {PHONE_MAIN}
      </a>
    </p>
  );
  return (
    <>
      <form onSubmit={submit} onFocus={() => setOpen(true)} className="card p-5 sm:p-7">
        {fields}

        {!open ? null : check === null ? (
          <div role="alert" className="mt-5">
            <p>{t("offline")}</p>
            {elsewhere}
          </div>
        ) : (
          <div className="mt-5">
            <label htmlFor={codeId} className={labelCls}>{t("code")}</label>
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
            <input id={codeId} name="code" required maxLength={10} inputMode="numeric" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} mt-2 sm:max-w-[240px]`} />
          </div>
        )}

        <button type="submit" disabled={(open && !check) || pending} className="btn-press mt-6 w-full rounded-card bg-primary px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-primary-bright disabled:opacity-60 sm:w-auto">
          {pending ? t("asking") : show}
        </button>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("privacy")}</p>
      </form>

      <div aria-live="polite">
        {answer && "error" in answer && (
          <div className="card mt-5 p-5 sm:p-7">
            <p className="font-semibold">{answer.error === "notFound" ? notFound : t(answer.error)}</p>
            {(answer.error === "notFound" || answer.error === "offline") && elsewhere}
          </div>
        )}
        {answer && !("error" in answer) && <section className="card mt-5 p-5 sm:p-7">{result(answer)}</section>}
      </div>
    </>
  );
}
