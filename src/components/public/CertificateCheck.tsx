"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import TrisForm, { inputCls, labelCls } from "@/components/public/TrisForm";
import { TRIS_REGISTER_PAGE, askCertificate, type Certificate } from "@/lib/tris";

/** Day, month, year as on the certificate itself, in Tashkent time. */
const date = (d: Date) => new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent" }).format(d);

/** Looks a certificate of conformity up in the state register. */
export default function CertificateCheck({ later }: { later?: boolean }) {
  const t = useTranslations("certCheck");
  const locale = useLocale();
  const [number, setNumber] = useState("");
  const [inn, setInn] = useState("");

  const result = (c: Certificate) => (
    <>
      <h2 className="text-sm font-semibold text-ink-soft">{t("result", { number: c.number })}</h2>
      <p className="mt-1 text-2xl font-bold leading-snug">{t(`state.${c.state ?? "unknown"}`)}</p>
      <dl className="mt-5 space-y-3 leading-snug">
        {[
          [t("from"), c.from && date(c.from)],
          [t("until"), c.until && date(c.until)],
          [t("owner"), c.owner],
          [t("body"), c.body],
        ].map(
          ([name, value]) =>
            value && (
              <div key={name}>
                <dt className="text-sm text-ink-soft">{name}</dt>
                <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
              </div>
            )
        )}
        {c.products.length > 0 && (
          <div>
            <dt className="text-sm text-ink-soft">{t("products")}</dt>
            {c.products.map((p, i) => (
              <dd key={i} className="mt-1 max-h-48 overflow-y-auto [overflow-wrap:anywhere]">
                {p.name}
                {p.code && <span className="block text-sm text-ink-soft">{t("code", { code: p.code })}</span>}
              </dd>
            ))}
          </div>
        )}
      </dl>
      <p className="mt-6 text-sm leading-relaxed text-ink-soft">{t("source")}</p>
    </>
  );

  return (
    <TrisForm
      later={later}
      show={t("show")}
      notFound={t("notFound")}
      page={TRIS_REGISTER_PAGE}
      ask={(code, key) => askCertificate(number, inn, code, key, locale)}
      result={result}
      fields={
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>{t("number")}</span>
            <input name="certificate" required maxLength={40} autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} className={inputCls} />
          </label>
          <label className="block">
            <span className={labelCls}>{t("inn")}</span>
            <input name="inn" required maxLength={20} inputMode="numeric" autoComplete="off" value={inn} onChange={(e) => setInn(e.target.value)} className={inputCls} />
          </label>
        </div>
      }
    />
  );
}
