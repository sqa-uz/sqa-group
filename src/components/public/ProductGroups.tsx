"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useScrollStep } from "@/lib/useScrollStep";

type Group = { q: string; icon: string; short: string; name: string; material: string };

// from the list's top at 60% of the window to its end at 75%, while the panel beside it is in full view
const flow = ({ top, height }: DOMRect, vh: number) => {
  const start = vh * 0.6;
  const end = Math.max(vh * 0.75, 610) - height;
  return (start - top) / Math.max(start - end, 1);
};

/**
 * Product groups in large type. Scrolling goes through them one by one, and the panel beside them draws the current
 * one; pointing at a group picks it. The ground of the section is a photo of the material the current group is made of.
 */
export default function ProductGroups({ title, text, groups, linkText }: { title: string; text: string; groups: Group[]; linkText: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useScrollStep(list, groups.length, flow);
  const now = groups[at];
  const [near, setNear] = useState(false);

  // the photos are fetched only when the visitor comes close to the section
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    if (list.current) seen.observe(list.current);
    return () => seen.disconnect();
  }, []);

  return (
    <>
    <div aria-hidden="true" className="material-stack">
      {near && groups.map((g, i) => <Image key={g.name} src={`/images/materials/${g.material}.webp`} alt="" fill loading="eager" sizes="100vw" data-on={i === at} className="material-photo" />)}
    </div>
    <div className="relative mx-auto max-w-[1200px] px-4 py-14">
      <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight lg:text-[2.5rem]">{title}</h2>
      <p className="mt-2 text-ink-soft lg:max-w-[30rem]">{text}</p>
      <div className="mt-7 grid items-start gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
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
          <Icon d={now.icon} className="group-icon mx-auto my-4 h-52 w-52" width={0.9} />
          <div>
            <p className="min-h-[3.9rem] text-2xl font-bold leading-snug">{now.name}</p>
            <Link href="/what-we-certify" className="btn-press mt-5 inline-block rounded-card bg-white px-5 py-3 text-sm font-bold text-[#1a2158]">
              {linkText}
            </Link>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function Icon({ d, className, width }: { d: string; className: string; width: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}
