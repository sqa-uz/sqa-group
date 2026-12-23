"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";

/**
 * Phones and tablets: call and apply stay under the thumb at the bottom of every page.
 * On a vacancy page "apply" means the job, not a certificate, so the button leads to that form.
 */
export default function MobileActionBar({ hiddenHrefs = [] }: { hiddenHrefs?: string[] }) {
  const t = useTranslations("nav");
  const forJob = usePathname().startsWith("/vacancies");
  const applyCls = "btn-press flex h-12 flex-1 items-center justify-center rounded-card bg-primary text-sm font-semibold text-white";
  return (
    <div className="action-bar fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-paper p-2 lg:hidden">
      <a
        href={PHONE_MAIN_TEL}
        aria-label={`${t("call")}: ${PHONE_MAIN}`}
        className="btn-press flex h-12 flex-1 items-center justify-center gap-2 rounded-card border border-primary/50 text-sm font-semibold text-primary"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
        </svg>
        {t("call")}
      </a>
      {forJob ? (
        <a href="#respond" className={applyCls}>
          {t("respond")}
        </a>
      ) : (
        !hiddenHrefs.includes("/apply") && (
          <Link href="/apply" className={applyCls}>
            {t("apply")}
          </Link>
        )
      )}
    </div>
  );
}
