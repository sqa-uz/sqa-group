"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";

type Group = { q: string; icon: string; short: string; name: string };

/** Product groups in large type. Scrolling goes through them one by one, and the panel beside them draws the current one; pointing at a group picks it. */
export default function ProductGroups({ groups, linkText }: { groups: Group[]; linkText: string }) {
  const [at, setAt] = useState(0);
  const now = groups[at];
  const list = useRef<HTMLUListElement>(null);
  const count = groups.length;

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let frame = 0;
    let last = 0;
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // from the list's top at 60% of the window to its end at 75%, while the panel is still in full view
      const start = vh * 0.6;
      const end = Math.max(vh * 0.75, 610) - height;
      const p = (start - top) / Math.max(start - end, 1);
      const next = Math.max(0, Math.min(count - 1, Math.floor(p * count)));
      // a group picked by hand stays until scrolling reaches another one
      if (next !== last) setAt((last = next));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [count]);

  return (
    <div className="mt-8 grid items-start gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div>
        <ul ref={list}>
          {groups.map((g, i) => (
            <li key={g.name}>
              <Link
                href={{ pathname: "/what-we-certify", query: { q: g.q } }}
                // the list also moves under a resting pointer; only a pointer that moves picks a group
                onPointerMove={(e) => {
                  if (e.movementX || e.movementY) setAt(i);
                }}
                onFocus={() => setAt(i)}
                data-on={i === at}
                className="group-line"
              >
                <Icon d={g.icon} className="h-7 w-7 shrink-0 lg:hidden" width={1.5} />
                <span className="min-w-0">{g.short}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/what-we-certify" className="btn-press mt-8 inline-block rounded-card border border-primary px-5 py-3 text-sm font-semibold text-primary hover:bg-primary hover:text-white lg:hidden">
          {linkText}
        </Link>
      </div>
      <div className="sticky top-32 hidden min-h-[470px] flex-col justify-between gap-7 bg-[#1a2158] p-9 text-white lg:flex">
        <Icon key={at} d={now.icon} className="group-draw mx-auto my-4 h-52 w-52" width={0.9} />
        <div>
          <p className="min-h-[3.9rem] text-2xl font-bold leading-snug">{now.name}</p>
          <Link href="/what-we-certify" className="btn-press mt-5 inline-block rounded-card bg-white px-5 py-3 text-sm font-bold text-[#1a2158]">
            {linkText}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Icon({ d, className, width }: { d: string; className: string; width: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path pathLength={1} d={d} />
    </svg>
  );
}
