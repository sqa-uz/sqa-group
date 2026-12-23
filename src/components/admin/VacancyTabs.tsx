import Link from "next/link";
import { adminHref, adminMessages, type AdminLocale } from "@/i18n/admin";

/** Switches between the vacancies and the candidates' responses; the number is the unread responses. */
export default function VacancyTabs({ locale, current, fresh }: { locale: AdminLocale; current: "vacancies" | "responses"; fresh: number }) {
  const t = adminMessages[locale].vacancies;
  const tabs = [
    { key: "vacancies", href: "/admin/vacancies", label: t.title, count: 0 },
    { key: "responses", href: "/admin/vacancies/responses", label: t.responses, count: fresh },
  ] as const;

  return (
    <nav aria-label={t.title} className="mb-6 flex gap-1 border-b border-line">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={adminHref(tab.href, locale)}
          aria-current={tab.key === current ? "page" : undefined}
          className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            tab.key === current ? "border-primary text-primary" : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          {tab.label}
          {tab.count > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white">{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
