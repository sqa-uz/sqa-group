"use client";

import { useEffect, useRef, useState } from "react";

type Step = { title: string; text: string };
type Row = { label: string; value: string };

/** The step at which the decision is made and the mark appears. */
const DECISION = 4;

/**
 * Certification steps beside an applicant's file. Scrolling opens the steps one by one and fills in the file.
 * On tall wide screens the block stays in place while that happens (`.steps-track` in globals.css).
 */
export default function StepsFile({ title, steps, rows, file }: { title: string; steps: Step[]; rows: Row[]; file: { title: string; note: string; mark: string } }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = track.current;
    const inner = stage.current;
    const ol = list.current;
    if (!el || !inner || !ol) return;
    let frame = 0;
    let last = -1;

    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const free = height - inner.offsetHeight;
      const p =
        free > 1
          ? (parseFloat(getComputedStyle(inner).top) - top) / free
          : (vh * 0.55 - top) / Math.max(height - vh * 0.3, vh * 0.5);
      const next = Math.max(0, Math.min(steps.length - 1, Math.floor(p * steps.length)));
      // a step opened by hand stays open until scrolling reaches another one
      if (next !== last) setAt((last = next));
    };
    // room for the longest text, so opening a step never moves the page under the reader
    const measure = () => {
      let heads = 0;
      let text = 0;
      for (const li of ol.children) {
        heads += (li.firstElementChild as HTMLElement).offsetHeight;
        text = Math.max(text, li.querySelector("p")?.offsetHeight ?? 0);
      }
      ol.style.minHeight = `${heads + text}px`;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    const size = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    size.observe(inner);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [steps.length]);

  return (
    <div ref={track} className="steps-track">
      <div ref={stage} className="steps-stage mx-auto max-w-[1200px] px-4 py-12">
        <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight text-ink lg:text-[2.5rem]">{title}</h2>
        <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="overflow-hidden bg-night px-5 pt-6 lg:order-2 lg:px-11 lg:pt-8">
            <div className="steps-sheet">
              <p className="text-xl font-extrabold">{file.title}</p>
              <p className="text-sm text-[#4a5078]">{file.note}</p>
              <dl>
                {rows.map((r, i) => (
                  <div key={r.label} data-in={i <= at}>
                    <dt>{r.label}</dt>
                    <dd>{r.value}</dd>
                  </div>
                ))}
              </dl>
              <span className="steps-mark" data-in={at >= DECISION}>
                {file.mark}
              </span>
            </div>
          </div>
          <ol ref={list} className="-mx-4 lg:order-1">
            {steps.map((s, i) => (
              <li key={s.title} className="steps-item" data-state={i === at ? "on" : i < at ? "done" : "next"}>
                <h3>
                  <button type="button" aria-expanded={i === at} aria-controls={`step-${i}`} onClick={() => setAt(i)}>
                    {s.title}
                  </button>
                </h3>
                <div id={`step-${i}`} className="steps-text">
                  <div>
                    <p>{s.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
