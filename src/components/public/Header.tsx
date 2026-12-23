"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import TashkentNow from "./TashkentNow";
import type { Weather } from "@/lib/weather";
import { cssTimeMs } from "@/lib/motion";
import { ACCREDITATION, OFFER_PDF } from "@/lib/company";

/**
 * Main menu: four groups and Contacts. Every item keeps its own href so the admin
 * page toggles (hiddenHrefs) can remove it. `external` items are plain links (PDF).
 */
type NavItem = { href: string; key: string; hint?: string; external?: boolean };
type NavGroup = { key: string; items: NavItem[]; width?: string };

const GROUPS: NavGroup[] = [
  {
    key: "groupServices",
    width: "w-80",
    items: [
      { href: "/certification-body", key: "certificationBody", hint: ACCREDITATION.body },
      { href: "/laboratories/sqa", key: "labSqa", hint: ACCREDITATION.labSqa },
      { href: "/laboratories/s-lab", key: "labSlab", hint: ACCREDITATION.labSlab },
      { href: "/laboratories", key: "labsAll" },
      { href: "/schemes", key: "schemes" },
    ],
  },
  {
    key: "accreditation",
    items: [
      { href: "/accreditation/certification", key: "accreditationCertification" },
      { href: "/accreditation/laboratories", key: "accreditationLaboratories" },
      { href: "/what-we-certify", key: "products" },
    ],
  },
  {
    key: "groupCompany",
    items: [
      { href: "/about", key: "about" },
      { href: "/structure", key: "structureShort" },
      { href: "/team", key: "team" },
      { href: "/vacancies", key: "vacancies" },
      { href: "/financing", key: "financing" },
      { href: "/news", key: "news" },
    ],
  },
  {
    key: "groupClients",
    items: [
      { href: "/apply", key: "apply" },
      { href: "/verify", key: "verify" },
      { href: "/rules", key: "rules" },
      { href: OFFER_PDF, key: "offerTitle", external: true },
      { href: "/privacy", key: "privacy" },
      { href: "/appeals", key: "appeals" },
    ],
  },
];

type MenuItem = { href: string; label: string; hint?: string; external?: boolean };

/** Header drop-down ("Laboratories", "Accreditation"): click to open, closes on blur, Escape or choice. */
function NavDropdown({
  label,
  items,
  active,
  align = "right",
  width = "w-72",
}: {
  label: string;
  items: MenuItem[];
  active?: boolean;
  align?: "left" | "right";
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  // Dropdown phase for the transitions-dev menu: open → closing (plays the close) → rest.
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    setClosing(false);
    setOpen(true);
  };
  const hide = () => {
    if (!open) return;
    setOpen(false);
    setClosing(true);
    const ms = cssTimeMs(document.documentElement, "--dropdown-close-dur", 150);
    timer.current = setTimeout(() => setClosing(false), ms);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <div
      // .t-acc only drives the chevron flip here; the menu itself is a .t-dropdown.
      className="t-acc relative"
      data-open={open}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") hide();
      }}
    >
      <button
        type="button"
        className={`nav-link flex items-center gap-1 whitespace-nowrap py-1.5 text-sm font-medium transition-colors hover:text-primary ${
          active ? "text-primary" : "text-ink"
        }`}
        onClick={() => (open ? hide() : show())}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {label}
        <span className="t-acc-chevron" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M4 6.5L8 10.5L12 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div
        data-origin={align === "right" ? "top-right" : "top-left"}
        className={`t-dropdown absolute ${align === "right" ? "right-0" : "left-0"} top-full mt-2 ${width} rounded-card border border-line bg-paper p-2 shadow-card${
          open ? " is-open" : closing ? " is-closing" : ""
        }`}
      >
        {items.map((item) => {
          const cls = "block rounded-[2px] px-3 py-2 text-sm text-ink hover:bg-band hover:text-primary";
          const body = (
            <>
              {item.label}
              {item.hint && <span className="mt-0.5 block text-[11px] font-semibold tracking-wide text-ink-soft">{item.hint}</span>}
            </>
          );
          return item.external ? (
            <a key={item.href} href={item.href} target="_blank" rel="noopener" onClick={hide} className={cls}>
              {body}
            </a>
          ) : (
            <Link key={item.href} href={item.href} onClick={hide} className={cls}>
              {body}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function Header({ hiddenHrefs = [], weather = null }: { hiddenHrefs?: string[]; weather?: Weather | null }) {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const hidden = new Set(hiddenHrefs);
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.href)) })).filter((g) => g.items.length > 0);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const linkCls = (href: string) =>
    `nav-link whitespace-nowrap py-1.5 text-sm font-medium transition-colors hover:text-primary ${isActive(href) ? "text-primary" : "text-ink"}`;

  return (
    <div className="sticky top-0 z-50">
    {/* Utility bar: contacts, theme, language and the request button */}
    <div className="hidden border-b border-line bg-band lg:block">
      <div className="mx-auto flex h-11 max-w-[1320px] items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-5 text-xs font-medium text-ink-soft">
          <TashkentNow weather={weather} />
          <span aria-hidden="true" className="h-3 w-px bg-line" />
          <a href="tel:+998951958040" className="whitespace-nowrap transition-colors hover:text-primary">
            +998 95 195 80 40
          </a>
          <a href="mailto:info@sqa.uz" className="hidden transition-colors hover:text-primary xl:inline">
            info@sqa.uz
          </a>
          {!hidden.has("/verify") && (
            <Link href="/verify" className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-ink transition-colors hover:text-primary">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 1.5l5.5 2v4c0 3.4-2.3 5.9-5.5 7-3.2-1.1-5.5-3.6-5.5-7v-4zM5.5 8l1.8 1.8L10.7 6" />
              </svg>
              {t("verify")}
            </Link>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <LanguageSwitcher />
          <a
            href={OFFER_PDF}
            target="_blank"
            rel="noopener"
            title={t("offerTitle")}
            aria-label={t("offerTitle")}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-card border border-primary/40 bg-paper px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white sm:px-3"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M9 13h6M9 17h4" />
            </svg>
            <span className="hidden sm:inline">{t("offer")}</span>
          </a>
          {!hidden.has("/apply") && (
            <Link
              href="/apply"
              className="whitespace-nowrap rounded-card bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-bright sm:px-4"
            >
              {t("request")}
            </Link>
          )}
        </div>
      </div>
    </div>

    <header className="relative border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-3" aria-label={tc("companyName")}>
          <Image src="/images/logo/logo-black.jpg" alt="" width={48} height={48} className="rounded-[2px]" priority />
          <span className="text-[13px] font-bold leading-tight max-sm:hidden sm:text-sm">
            Standart and Quality
            <br />
            Assessment Group
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
          {groups.map((g, i) => (
            <NavDropdown
              key={g.key}
              label={t(g.key)}
              active={g.items.some((item) => !item.external && isActive(item.href))}
              align={i < 2 ? "left" : "right"}
              width={g.width}
              items={g.items.map((item) => ({ href: item.href, label: t(item.key), hint: item.hint, external: item.external }))}
            />
          ))}
          {!hidden.has("/contacts") && (
            <Link href="/contacts" className={linkCls("/contacts")}>
              {t("contacts")}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <button
            className="flex h-11 w-11 items-center justify-center rounded-card border border-line"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menu"
          >
            <span className="t-icon-swap" data-state={open ? "b" : "a"} aria-hidden="true">
              <span className="t-icon" data-icon="a">
                <svg width="18" height="14" viewBox="0 0 18 14">
                  <path d="M0 1h18M0 7h18M0 13h18" stroke="currentColor" strokeWidth="2" />
                </svg>
              </span>
              <span className="t-icon" data-icon="b">
                <svg width="18" height="14" viewBox="0 0 18 14">
                  <path d="M2 2l14 10M16 2L2 12" stroke="currentColor" strokeWidth="2" />
                </svg>
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu: grows open as an accordion panel under the header bar. */}
      <div className="t-acc lg:hidden" data-open={open}>
        <div className="t-acc-panel">
          <div className="t-acc-panel-inner" inert={!open}>
            <nav className="max-h-[70vh] overflow-y-auto border-t border-line bg-paper px-4 py-3" aria-label="Mobile">
              <div className="flex justify-end pb-1">
                <ThemeToggle />
              </div>
              {groups.map((g) => (
                <div key={g.key} className="py-1">
                  <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-ink-soft">{t(g.key)}</p>
                  {g.items.map((item) => {
                    const cls = "block rounded-[2px] px-2 py-2.5 text-sm font-medium text-ink hover:bg-band hover:text-primary";
                    return item.external ? (
                      <a key={item.href} href={item.href} target="_blank" rel="noopener" onClick={() => setOpen(false)} className={cls}>
                        {t(item.key)}
                      </a>
                    ) : (
                      <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={cls}>
                        {t(item.key)}
                      </Link>
                    );
                  })}
                </div>
              ))}
              {!hidden.has("/contacts") && (
                <Link
                  href="/contacts"
                  onClick={() => setOpen(false)}
                  className="mt-1 block rounded-[2px] border-t border-line px-2 py-3 text-sm font-semibold text-ink hover:text-primary"
                >
                  {t("contacts")}
                </Link>
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
    </div>
  );
}
