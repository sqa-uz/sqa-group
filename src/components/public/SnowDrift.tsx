"use client";

import { useSyncExternalStore } from "react";
import { newYear } from "@/lib/newYear";

const never = () => () => {};

/** Snow lying on the footer. The browser checks the season itself: many pages are built once and kept. */
export default function SnowDrift() {
  const on = useSyncExternalStore(never, () => newYear(new Date()) !== null, () => false);
  if (!on) return null;
  return (
    <svg aria-hidden="true" data-testid="snowdrift" className="pointer-events-none absolute inset-x-0 top-0 h-7 w-full" viewBox="0 0 1200 28" preserveAspectRatio="none">
      <path d="M0 0H1200V10C1130 24 1080 8 1010 13S890 27 810 17 690 6 610 15 480 26 400 15 270 8 190 17 70 25 0 12Z" fill="#fff" />
    </svg>
  );
}
