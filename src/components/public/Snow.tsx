"use client";

import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number; turn: number; crystal: boolean };

/** Snow falling behind the hero's text. It stands still while paused, off screen and under reduced motion. */
export default function Snow({ paused }: { paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef(paused);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    still.current = paused;
    wake.current();
  }, [paused]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Flake[] = [];
    let w = 0;
    let h = 0;
    let frame = 0;
    let last = 0;
    let shown = true;
    // over the hero's words the snow is faint, so they stay easy to read
    let words = { left: 0, right: 0, top: 0, bottom: 0 };

    const make = (): Flake => {
      const crystal = Math.random() < 0.3;
      const r = crystal ? 5 + Math.random() * 6 : 1 + Math.random() * 2.2;
      // nearer flakes are larger and fall faster
      const speed = crystal ? 22 + r * 2.5 : 14 + r * 11;
      return { x: Math.random() * w, y: Math.random() * h, r, speed, sway: 8 + Math.random() * 16, phase: Math.random() * 6.28, turn: (Math.random() - 0.5) * 0.8, crystal };
    };
    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ctx.fillStyle = "#fff";
      ctx.lineCap = "round";
      for (const f of flakes) {
        const x = f.x + Math.sin(t * 0.6 + f.phase) * f.sway;
        const faint = x > words.left && x < words.right && f.y > words.top && f.y < words.bottom;
        ctx.globalAlpha = (f.crystal ? 0.75 : 0.35 + f.r * 0.15) * (faint ? 0.22 : 1);
        ctx.beginPath();
        if (!f.crystal) {
          ctx.arc(x, f.y, f.r, 0, 6.2832);
          ctx.fill();
          continue;
        }
        ctx.lineWidth = Math.max(0.9, f.r * 0.13);
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + f.phase + t * f.turn;
          const c = Math.cos(a) * f.r;
          const s = Math.sin(a) * f.r;
          ctx.moveTo(x, f.y);
          ctx.lineTo(x + c, f.y + s);
          // two short twigs on every arm
          for (const side of [-1, 1]) {
            const b = a + side * 0.9;
            ctx.moveTo(x + c * 0.55, f.y + s * 0.55);
            ctx.lineTo(x + c * 0.55 + Math.cos(b) * f.r * 0.36, f.y + s * 0.55 + Math.sin(b) * f.r * 0.36);
          }
        }
        ctx.stroke();
      }
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (const f of flakes) {
        f.y += f.speed * dt;
        if (f.y > h + 12) {
          f.y = -12;
          f.x = Math.random() * w;
        }
      }
      draw(now / 1000);
      run();
    };
    const run = () => {
      if (!frame && shown && !still.current && !calm.matches) frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (still.current) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        last = performance.now();
        run();
      }
    };

    const size = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const copy = el.closest("section")?.querySelector(".hero-copy")?.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      if (copy) words = { left: copy.left - box.left - 8, right: copy.right - box.left + 8, top: copy.top - box.top - 8, bottom: copy.bottom - box.top + 8 };
      const n = Math.round(Math.min(110, Math.max(35, (w * h) / 9500)));
      if (flakes.length !== n) flakes = Array.from({ length: n }, make);
      draw(performance.now() / 1000);
      run();
    });
    size.observe(el);
    const seen = new IntersectionObserver((all) => {
      shown = all[all.length - 1].isIntersecting;
      last = performance.now();
      run();
    });
    seen.observe(el);
    const onCalm = () => wake.current();
    calm.addEventListener("change", onCalm);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      calm.removeEventListener("change", onCalm);
      wake.current = () => {};
    };
  }, []);

  return <canvas ref={canvas} data-testid="snow" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
