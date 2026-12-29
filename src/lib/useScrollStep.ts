import { useEffect, useState, type RefObject } from "react";

/** How far the block has come, 0 to 1, as it scrolls with the page. */
type Flow = (box: DOMRect, vh: number) => number;

/**
 * Turns scrolling into the number of the current item. The page never stops for it: the block scrolls as usual and
 * the items change on the way (owner's decision, 29.12.2026: no pinned blocks).
 * An item picked by hand stays until scrolling reaches another one.
 */
export function useScrollStep(block: RefObject<HTMLElement | null>, count: number, flow: Flow) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = block.current;
    if (!el) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const p = flow(el.getBoundingClientRect(), window.innerHeight);
      const next = Math.max(0, Math.min(count - 1, Math.floor(p * count)));
      if (next !== last) setAt((last = next));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    const size = new ResizeObserver(onScroll);
    size.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [block, count, flow]);

  return [at, setAt] as const;
}
