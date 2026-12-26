"use client";

import { useRef } from "react";
import { Link } from "@/i18n/navigation";
import { useScrollStep } from "@/lib/useScrollStep";

type Group = { q: string; icon: string; short: string; name: string };

const flow = ({ top, height }: DOMRect, vh: number) => (vh * 0.35 - top) / Math.max(height - vh * 0.4, vh * 0.5);

/**
 * Product groups in large type. Scrolling goes through them one by one, and the panel beside them draws the current
 * one; pointing at a group picks it. On wide screens the block stays in place meanwhile (`.groups-track` in globals.css).
 */
export default function ProductGroups({ title, text, groups, linkText }: { title: string; text: string; groups: Group[]; linkText: string }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [at, setAt] = useScrollStep(track, stage, groups.length, flow);
  const now = groups[at];

  return (
    <div ref={track} className="groups-track">
      <div ref={stage} className="groups-stage mx-auto max-w-[1200px] px-4 py-14">
        <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight lg:text-[2.5rem]">{title}</h2>
        <p className="mt-2 text-ink-soft">{text}</p>
        <div className="mt-7 grid items-stretch gap-14 lg:mt-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <ul>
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
          <div className="hidden flex-col justify-between gap-7 bg-[#1a2158] p-8 text-white lg:flex">
            <Icon key={at} d={now.icon} className="group-draw mx-auto h-0 min-h-24 w-52 grow basis-[0px]" width={0.9} />
            <div>
              <p className="min-h-[3.9rem] text-2xl font-bold leading-snug">{now.name}</p>
              <Link href="/what-we-certify" className="btn-press mt-5 inline-block rounded-card bg-white px-5 py-3 text-sm font-bold text-[#1a2158]">
                {linkText}
              </Link>
            </div>
          </div>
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
