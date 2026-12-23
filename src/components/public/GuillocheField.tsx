"use client";

import { useEffect, useRef } from "react";

const ROW = 24; // px between line pairs
const WAVE = 60; // px per half-wave
const REACH = 130; // px around the pointer where the lines swell

/** Security-paper lines that drift slowly and swell under the pointer. Still under reduced motion. */
export default function GuillocheField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let swell = 0;
    let target = 0;
    let px = 0;
    let py = 0;

    const draw = (time: number) => {
      swell += (target - swell) * 0.08;
      const shift = still ? 0 : time / 4200;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgb(255 255 255 / 0.15)";
      ctx.beginPath();
      for (let mid = ROW / 2; mid < h + ROW; mid += ROW) {
        for (const sign of [1, -1]) {
          for (let x = 0; x <= w + 6; x += 6) {
            const d2 = (x - px) ** 2 + ((mid - py) * 1.6) ** 2;
            const near = swell * Math.exp(-d2 / (REACH * REACH));
            const y = mid + sign * (6 + 13 * near) * Math.sin((x / WAVE) * Math.PI + shift + near * 1.5);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();
    };
    const loop = (time: number) => {
      draw(time);
      raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      target = 1;
    };
    const leave = () => {
      target = 0;
    };

    const size = new ResizeObserver(resize);
    size.observe(host);
    // the loop runs only while the strip is on screen
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) raf = requestAnimationFrame(loop);
    });
    seen.observe(host);
    if (!still) {
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
