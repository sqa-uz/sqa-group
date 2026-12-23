"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Required consent to personal data processing (Law ZRU-547). The server checks it too. */
export default function ConsentCheckbox({ text = "label" }: { text?: "label" | "candidate" }) {
  const t = useTranslations("consent");
  return (
    <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
      <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
      <span>
        {t.rich(text, {
          policy: (chunks) => (
            <Link href="/privacy" target="_blank" className="font-semibold text-primary underline underline-offset-2">
              {chunks}
            </Link>
          ),
        })}
      </span>
    </label>
  );
}
