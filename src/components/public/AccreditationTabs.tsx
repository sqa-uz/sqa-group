import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getDisabledPageKeys } from "@/lib/pageSettings";

const TABS = [
  { id: "certification", page: "accreditation-certification", href: "/accreditation/certification", label: "tabCertification" },
  { id: "laboratories", page: "accreditation-laboratories", href: "/accreditation/laboratories", label: "tabLaboratories" },
  { id: "schemes", page: "schemes", href: "/accreditation/schemes", label: "tabSchemes" },
] as const;

/** The three pages of the "Accreditation" section, one row of links above each page title. */
export default async function AccreditationTabs({ active }: { active: (typeof TABS)[number]["id"] }) {
  const t = await getTranslations("accreditation");
  const tn = await getTranslations("nav");
  const disabled = new Set(await getDisabledPageKeys());
  return (
    <nav aria-label={tn("accreditation")} className="mb-10 flex gap-6 border-b border-line text-[15px] font-semibold sm:gap-9 sm:text-base">
      {TABS.filter((tab) => !disabled.has(tab.page)).map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-2 py-3 transition-colors ${
            tab.id === active ? "border-primary text-ink" : "border-transparent text-ink-soft hover:border-line hover:text-ink"
          }`}
        >
          {t(tab.label)}
        </Link>
      ))}
    </nav>
  );
}
