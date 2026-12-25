"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

/** Public search of the customs Single Window. It can be used only on its own page: it answers no other site and has its own picture code. */
const SINGLE_WINDOW = "https://singlewindow.uz/poiskCRP/poiskCRP.jsp";

/** Copies the certificate number and opens the official search in a new tab; the number itself is not sent anywhere. */
export default function CertificateCheck() {
  const t = useTranslations("certCheck");
  const [number, setNumber] = useState("");
  const [copied, setCopied] = useState(false);

  const copy = () => {
    // the browser opens the page by itself; without the clipboard the visitor types the number there
    navigator.clipboard?.writeText(number.trim()).then(() => setCopied(true), () => setCopied(false));
  };

  return (
    <form action={SINGLE_WINDOW} target="_blank" rel="noopener noreferrer" onSubmit={copy} className="card p-5 sm:p-7">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">{t("number")}</span>
        {/* no name: the number must not go into the address of the other site */}
        <input required maxLength={40} autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} className="w-full rounded-card border border-line bg-paper px-4 py-3 text-base text-ink outline-none transition-colors focus:border-primary" />
      </label>
      <button type="submit" className="btn-press mt-6 w-full rounded-card bg-primary px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-primary-bright sm:w-auto">
        {t("open")} ↗
      </button>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t("how")}</p>
      <p aria-live="polite" className="text-sm font-semibold text-primary">{copied && <span className="mt-3 block">{t("copied")}</span>}</p>
    </form>
  );
}
