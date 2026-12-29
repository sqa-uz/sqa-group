"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import LearnChevron from "@/components/public/LearnChevron";
import { pickScheme, SUPPLIES, type SchemeKey, type Supply } from "@/lib/schemes";

export type SchemeCard = { code: string; title: string; text: string; facts: { label: string; value: string }[]; note?: string };
export type PickerText = {
  question: string;
  supplies: Record<Supply, string>;
  second: { serial: string; single: string };
  yes: string;
  no: string;
  result: string;
  confirm: string;
  all: string;
  apply: string;
};

/** Two short questions, and the certification scheme that follows from them. */
export default function SchemePicker({ text, cards, canApply }: { text: PickerText; cards: Partial<Record<SchemeKey, SchemeCard>>; canApply: boolean }) {
  const [supply, setSupply] = useState<Supply>("serial");
  const [yes, setYes] = useState(false);
  const second = supply === "serial" || supply === "single" ? text.second[supply] : null;
  const card = cards[pickScheme(supply, yes)]!;

  return (
    <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
      <div>
        <fieldset>
          <legend className="text-lg font-bold">{text.question}</legend>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {SUPPLIES.map((s) => (
              <Choice
                key={s}
                name="supply"
                label={text.supplies[s]}
                checked={supply === s}
                onChange={() => {
                  setSupply(s);
                  setYes(false);
                }}
              />
            ))}
          </div>
        </fieldset>
        {/* the row keeps its height, so the page does not move when the second question goes */}
        <div className="mt-7 sm:min-h-[6.5rem]">
          {second && (
            <fieldset>
              <legend className="text-lg font-bold">{second}</legend>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Choice name="second" label={text.no} checked={!yes} onChange={() => setYes(false)} />
                <Choice name="second" label={text.yes} checked={yes} onChange={() => setYes(true)} />
              </div>
            </fieldset>
          )}
        </div>
        <div className="mt-6 max-w-[34rem] space-y-3 leading-relaxed text-ink-soft" aria-live="polite">
          {card.note && <p>{card.note}</p>}
          <p>{text.confirm}</p>
        </div>
      </div>

      <div className="card flex flex-col p-6 sm:p-8">
        <div aria-live="polite">
          <p className="text-ink-soft">{text.result}</p>
          <p className="mt-1 text-6xl font-bold leading-none tracking-tight text-primary" data-testid="scheme-code">
            {card.code}
          </p>
          <p className="mt-4 text-xl font-bold leading-snug">{card.title}</p>
          <p className="mt-2 leading-relaxed text-ink-soft">{card.text}</p>
          <dl className="mt-5 grid gap-3">
            {card.facts.map((f) => (
              <div key={f.label} className="grid gap-x-5 sm:grid-cols-[10rem_1fr]">
                <dt className="text-ink-soft">{f.label}</dt>
                <dd className="font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-6">
          {canApply && (
            <Link href="/apply" className="t-learn btn-press btn-accent inline-flex min-h-12 items-center gap-2 px-6">
              {text.apply} <LearnChevron size={16} />
            </Link>
          )}
          <Link href="/accreditation/schemes" className="font-semibold text-primary hover:underline">
            {text.all}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Choice({ name, label, checked, onChange }: { name: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="picker-choice">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}
