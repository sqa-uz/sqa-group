import { useLocale, useTranslations } from "next-intl";
import { certificateDate } from "@/i18n/locale";
import { ACCREDITATION } from "@/lib/company";
import GuillocheField from "./GuillocheField";

/**
 * Signature element: certificate-edge strip with live guilloche lines
 * (the security-paper language of SQA's own accreditation certificates),
 * carrying the real O'ZAK registry data.
 */
export default function AccreditationRibbon() {
  const t = useTranslations("home");
  const locale = useLocale();

  const items = [
    { label: t("ribbonCertBody"), number: ACCREDITATION.body, standard: "ISO/IEC 17065:2015", valid: "11.01.2027" },
    { label: t("ribbonLab"), number: ACCREDITATION.labSqa, standard: "ISO/IEC 17025:2019", valid: "10.01.2027" },
    { label: t("ribbonLabSlab"), number: ACCREDITATION.labSlab, standard: "ISO/IEC 17025:2019", valid: "11.05.2031" },
  ];

  return (
    <section aria-label={t("certificatesTitle")} className="relative overflow-hidden bg-night text-white">
      <GuillocheField />
      <div className="relative mx-auto grid max-w-[1200px] gap-x-8 gap-y-5 px-4 py-6 md:grid-cols-3">
        {items.map((item, i) => (
          <div key={item.number} className="flex items-center gap-4">
            <svg width="40" height="40" viewBox="0 0 34 34" fill="none" aria-hidden="true" className="ribbon-seal shrink-0" style={{ "--i": i } as React.CSSProperties}>
              <circle cx="17" cy="17" r="16" stroke="currentColor" strokeOpacity="0.5" />
              <circle className="ribbon-seal-ring" cx="17" cy="17" r="12" stroke="currentColor" strokeOpacity="0.8" strokeDasharray="2 3" />
              <path className="ribbon-seal-check" pathLength={1} d="M11.5 17.5l3.5 3.5 7-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80">{item.label}</p>
              <p className="font-bold">{item.number}</p>
              <p className="text-xs text-white/80">
                {item.standard} · {t("ribbonValid", { date: certificateDate(item.valid, locale) })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
