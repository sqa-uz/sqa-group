import { useEffect, useState, type RefObject } from "react";

/** How far the block has come, 0 to 1, when it scrolls with the page instead of staying in place. */
type Flow = (track: DOMRect, vh: number) => number;

/**
 * Turns scrolling into the number of the current item. Where CSS makes the track taller than its sticky stage, the
 * stage stays in place and the items change meanwhile; elsewhere `flow` says how far the block has come.
 * An item picked by hand stays until scrolling reaches another one.
 */
export function useScrollStep(track: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>, count: number, flow: Flow) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = track.current;
    const inner = stage.current;
    if (!el || !inner) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const free = box.height - inner.offsetHeight;
      const p = free > 1 ? (parseFloat(getComputedStyle(inner).top) - box.top) / free : flow(box, window.innerHeight);
      const next = Math.max(0, Math.min(count - 1, Math.floor(p * count)));
      if (next !== last) setAt((last = next));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    const size = new ResizeObserver(onScroll);
    size.observe(inner);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [track, stage, count, flow]);

  return [at, setAt] as const;
}
