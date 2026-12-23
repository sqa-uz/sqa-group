"use client";

import { useRef } from "react";

const MAX = 12; // degrees at the edges

/** transitions-dev "card hover tilt" with a hologram sheen; mouse only, flat under reduced motion. */
export default function Tilt({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const card = useRef<HTMLDivElement>(null);

  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = card.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    e.currentTarget.classList.add("is-hover");
    el.classList.add("is-tilting");
    el.style.setProperty("--tilt-ry", `${((x - 0.5) * MAX).toFixed(2)}deg`);
    el.style.setProperty("--tilt-rx", `${((0.5 - y) * MAX).toFixed(2)}deg`);
    el.style.setProperty("--tilt-gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--tilt-gy", `${(y * 100).toFixed(1)}%`);
  };
  const reset = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.classList.remove("is-hover");
    card.current?.classList.remove("is-tilting");
    card.current?.style.setProperty("--tilt-rx", "0deg");
    card.current?.style.setProperty("--tilt-ry", "0deg");
  };

  return (
    <div className={`t-tilt ${className}`} onPointerMove={track} onPointerLeave={reset}>
      <div ref={card} className="t-tilt-card">
        {children}
        <div className="t-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
