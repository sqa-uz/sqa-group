"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Row = { label: string; value: string };
type Text = { title: string; text: string; start: string; again: string; sheet: string; joke: string; mark: string; unit: string; picture: string };

/** Travel of the press to the glass, and how much further it goes: in units of the drawing. */
const REACH = 66;
const SQUEEZE = 24;
const BAUBLE = 168;
const TIME = 5200;

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
const part = (p: number, from: number, to: number) => ease(Math.max(0, Math.min(1, (p - from) / (to - from))));

/**
 * New Year joke from our own laboratory: the press that tests balls (its photo is on this page) tests a Christmas
 * bauble. The load stops at the number of the year and the glass holds. Runs once when it comes into view.
 */
export default function BaubleTest({ year, text, rows }: { year: number; text: Text; rows: Row[] }) {
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<SVGGElement>(null);
  const bauble = useRef<SVGGElement>(null);
  const load = useRef<SVGTextElement>(null);
  const frame = useRef(0);
  const [stage, setStage] = useState(0); // how many rows are filled in; one more than rows: passed
  const [busy, setBusy] = useState(false);

  const place = useCallback(
    (p: number) => {
      const down = p < 0.7 ? part(p, 0.02, 0.24) : 1 - part(p, 0.76, 0.98);
      const squeeze = p < 0.7 ? part(p, 0.26, 0.6) : 1 - part(p, 0.72, 0.78);
      press.current?.setAttribute("transform", `translate(0 ${down * REACH + squeeze * SQUEEZE})`);
      bauble.current?.setAttribute("transform", `translate(260 434) scale(${1 + squeeze * 0.07} ${1 - (squeeze * SQUEEZE) / BAUBLE})`);
      if (load.current) load.current.textContent = String(Math.round(part(p, 0.26, 0.6) * year));
    },
    [year],
  );

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const last = rows.length + 1;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(1);
      setStage(last);
      return;
    }
    setBusy(true);
    setStage(1);
    const began = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - began) / TIME, 1);
      place(p);
      setStage(p < 0.6 ? 1 : p < 0.8 ? 2 : p < 0.88 ? 3 : p < 0.97 ? 4 : last);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else setBusy(false);
    };
    frame.current = requestAnimationFrame(tick);
  }, [place, rows.length]);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      (all) => {
        if (!all.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        run();
      },
      { threshold: 0.55 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [run]);

  const passed = stage > rows.length;
  return (
    <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
      <div ref={root} className="lg:order-2">
        <svg viewBox="0 0 520 560" role="img" aria-label={text.picture} className="mx-auto block w-full max-w-[30rem]">
          {/* columns and the fixed top beam */}
          {[112, 384].map((x) => (
            <g key={x}>
              <rect x={x} y="50" width="24" height="410" fill="#c9cfe3" />
              <path d={Array.from({ length: 18 }, (_, k) => `M${x} ${90 + k * 20}h24`).join("")} stroke="#98a1c2" strokeWidth="3" />
            </g>
          ))}
          <rect x="76" y="24" width="368" height="44" rx="4" fill="#c8202b" />

          {/* the bauble: our guilloche waves on it */}
          <g ref={bauble} transform="translate(260 434)">
            <g transform="rotate(38 0 -84)">
              <path d="M0-180c-14-22 14-30 8-8" fill="none" stroke="#ffe9c7" strokeWidth="4" strokeLinecap="round" />
              <rect x="-15" y="-181" width="30" height="18" rx="3" fill="#f2c36b" />
            </g>
            <circle cy="-84" r="84" fill="#ff8a1c" />
            <clipPath id="bauble-clip">
              <circle cy="-84" r="84" />
            </clipPath>
            <g clipPath="url(#bauble-clip)" fill="none">
              <rect x="-90" y="-112" width="180" height="56" fill="#1a2158" />
              <path d="M-96-84q12-22 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0M-96-84q12 22 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" stroke="#fff" strokeWidth="3" />
              <path d="M-90-118H90M-90-50H90" stroke="#ffe9c7" strokeWidth="4" />
              <path d="M-58-112a64 64 0 0 1 34-32" stroke="#fff" strokeOpacity=".85" strokeWidth="9" strokeLinecap="round" transform="translate(0 -4)" />
            </g>
          </g>

          {/* the moving beam */}
          <g ref={press}>
            <rect x="96" y="92" width="328" height="44" rx="4" fill="#e0303b" />
            <rect x="248" y="136" width="24" height="48" fill="#98a1c2" />
            <rect x="196" y="184" width="128" height="16" rx="2" fill="#eef1fa" />
          </g>

          {/* base with the load display */}
          <rect x="186" y="434" width="148" height="16" rx="2" fill="#98a1c2" />
          <rect x="60" y="450" width="400" height="94" rx="4" fill="#eef1fa" />
          <rect x="84" y="468" width="210" height="58" rx="3" fill="#10153a" />
          <text ref={load} x="228" y="511" textAnchor="end" fill="#ffb469" fontSize="40" fontWeight="700" data-testid="load" style={{ fontVariantNumeric: "tabular-nums" }}>
            0
          </text>
          <text x="238" y="511" fill="#fff" fontSize="24" fontWeight="600">
            {text.unit}
          </text>
          <circle cx="416" cy="497" r="20" fill="#f2c94c" />
          <circle cx="416" cy="497" r="13" fill="#c8202b" />
          <circle cx="352" cy="497" r="9" fill={passed ? "#2f9e62" : "#c3c9dd"} />
        </svg>
      </div>

      <div>
        <h2 className="text-balance text-[1.75rem] font-extrabold leading-tight tracking-tight lg:text-[2.5rem]">{text.title}</h2>
        <p className="mt-3 max-w-xl leading-relaxed text-white/90 sm:text-lg">{text.text}</p>
        <div className="steps-sheet bauble-sheet mt-7">
          <p className="text-xl font-extrabold">{text.sheet}</p>
          <p className="text-sm text-[#4a5078]">{text.joke}</p>
          <dl>
            {rows.map((r, i) => (
              <div key={r.label} data-in={i < stage}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          <span className="steps-mark" data-in={passed}>
            {text.mark}
          </span>
        </div>
        <button type="button" onClick={run} disabled={busy} className="btn-press mt-8 inline-flex min-h-12 items-center rounded-card bg-white px-6 font-bold text-night hover:bg-[#dfe5ff] disabled:opacity-60">
          {stage ? text.again : text.start}
        </button>
      </div>
    </div>
  );
}
