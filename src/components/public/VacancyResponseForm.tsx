"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import ConsentCheckbox from "./ConsentCheckbox";
import SuccessCheck from "./SuccessCheck";
import { MAX_RESUME_BYTES, RESUME_ACCEPT } from "@/lib/vacancies";
import { submitVacancyResponse, type ResponseState } from "@/lib/vacancyResponses";

const inputCls =
  "w-full rounded-card border border-line bg-paper px-3 py-2.5 text-base text-ink outline-none transition-colors focus:border-primary sm:text-sm";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-soft";

/** Response to one vacancy, or a general CV when `vacancyId` is not given. */
export default function VacancyResponseForm({ vacancyId }: { vacancyId?: string }) {
  const t = useTranslations("vacancies");
  const tConsent = useTranslations("consent");
  const locale = useLocale();
  const [state, action, pending] = useActionState<ResponseState | undefined, FormData>(submitVacancyResponse, undefined);
  const [file, setFile] = useState<File | null>(null);
  const [tooBig, setTooBig] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLDivElement>(null);

  // The form collapses into a short message: bring it into view and to screen readers.
  useEffect(() => {
    if (!state?.ok) return;
    done.current?.scrollIntoView({ block: "center" });
    done.current?.focus({ preventScroll: true });
  }, [state]);

  const clearFile = () => {
    if (fileInput.current) fileInput.current.value = "";
    setFile(null);
  };
  const chooseFile = (next: File | null) => {
    const big = (next?.size ?? 0) > MAX_RESUME_BYTES;
    setTooBig(big);
    if (big) clearFile();
    else setFile(next);
  };

  if (state?.ok) {
    return (
      <div ref={done} tabIndex={-1} role="status" className="rounded-card border border-green-200 bg-green-50 p-6 text-center outline-none">
        <SuccessCheck className="mx-auto text-green-600" />
        <p className="mt-3 font-semibold text-green-800">{t("success")}</p>
        <p className="mt-1 text-sm text-green-800">{t("successText")}</p>
      </div>
    );
  }

  const error = tooBig ? "file-size" : state?.error;
  const optional = <span className="font-medium normal-case tracking-normal">({t("optional")})</span>;

  return (
    <form
      action={action}
      onSubmit={(event) => {
        // Sent by hand: a plain form action would clear the text and the file when the server returns an error.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4"
    >
      <input type="hidden" name="locale" value={locale} />
      {vacancyId && <input type="hidden" name="vacancyId" value={vacancyId} />}
      {/* honeypot — hidden from real users */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <label className="block">
        <span className={labelCls}>{t("name")}</span>
        <input name="name" required maxLength={200} autoComplete="name" className={inputCls} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>{t("phone")}</span>
          <input name="phone" type="tel" required maxLength={50} autoComplete="tel" placeholder={locale === "zh" ? "+86" : "+998"} className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>{t("email")} {optional}</span>
          <input name="email" type="email" maxLength={200} autoComplete="email" className={inputCls} />
        </label>
      </div>
      <label className="block">
        <span className={labelCls}>{t("message")} {file && optional}</span>
        <textarea name="message" required={!file} rows={4} maxLength={4000} className={inputCls} />
      </label>

      <div>
        <span className={labelCls}>{t("resume")} {optional}</span>
        {/* the invisible input covers the whole box, so a click, the keyboard and a dropped file all work natively */}
        <div
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={() => setDragging(false)}
          className={`relative flex items-center gap-3 rounded-card border border-dashed px-4 py-3 transition-colors hover:border-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
            dragging || file ? "border-primary bg-primary/5" : "border-ink-soft/50"
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-primary">
            <path d={file ? "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 14.5l2.2 2.2L15.5 12" : "M12 16V5m0 0L8 9m4-4l4 4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"} />
          </svg>
          <span className="min-w-0 flex-1">
            <span className={`block text-sm font-semibold leading-snug text-ink ${file ? "truncate" : ""}`}>{file ? file.name : t("resumePick")}</span>
            <span className="mt-0.5 block text-xs text-ink-soft">{t("resumeHint")}</span>
          </span>
          <input
            ref={fileInput}
            type="file"
            name="resume"
            accept={RESUME_ACCEPT}
            aria-label={`${t("resume")}: ${t("resumeHint")}`}
            onChange={(event) => chooseFile(event.currentTarget.files?.[0] ?? null)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          {file && (
            <button
              type="button"
              onClick={clearFile}
              aria-label={t("resumeRemove")}
              title={t("resumeRemove")}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-card text-ink-soft transition-colors hover:text-primary"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <ConsentCheckbox text="candidate" />

      <p role="alert" className="text-sm font-medium text-red-600 empty:hidden">
        {error && (error === "consent" ? tConsent("error") : t(`errors.${error}`))}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-card bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-bright disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {pending ? t("sending") : t("submit")}
      </button>
    </form>
  );
}
