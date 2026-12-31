"use client";

import { useEffect, useRef } from "react";

/** Eight crystals in a row, 128 px each. They were grown by a model of ice growth (Reiter's cellular automaton), not drawn. */
const CRYSTALS = "/images/snow.webp";
const CELL = 128;

type Flake = { x: number; y: number; z: number; size: number; kind: number; turn: number; spin: number; tilt: number; flip: number; phase: number };
type Lamp = { x: number; y: number; phase: number; pace: number; size: number };
type Ledge = { left: number; right: number; top: number; heap: Float32Array; max: number };

/** A soft round dot, painted once and reused: drawing blurred flakes one by one would be slow. */
function dot(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const paint = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  g.fillStyle = paint;
  g.fillRect(0, 0, size, size);
  return c;
}

/**
 * New Year weather: snow with depth, a string of warm lamps under the menu, and snow that settles on `data-ledge`
 * elements of the same section. Stands still while paused, off screen and under reduced motion.
 * `behind`: only snow, over the whole window and behind the content of the page, blue-grey to be seen on white.
 */
export default function Winter({ paused, behind = false }: { paused: boolean; behind?: boolean }) {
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
    const soft = dot(64, [[0, "rgb(255 255 255 / 0.95)"], [0.35, "rgb(255 255 255 / 0.6)"], [1, "rgb(255 255 255 / 0)"]]);
    const glow = dot(128, [[0, "rgb(255 196 110 / 0.75)"], [0.18, "rgb(255 170 80 / 0.32)"], [0.5, "rgb(255 150 60 / 0.09)"], [1, "rgb(255 140 50 / 0)"]]);
    const crystals = new Image();
    crystals.src = CRYSTALS;
    let ice: CanvasImageSource = crystals;
    const tint = (picture: CanvasImageSource, width: number, height: number) => {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const g = c.getContext("2d")!;
      g.drawImage(picture, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#b9c4e6";
      g.fillRect(0, 0, width, height);
      return c;
    };
    const flake = behind ? tint(soft, 64, 64) : soft;

    let flakes: Flake[] = [];
    let wires: Path2D[] = [];
    let lamps: Lamp[] = [];
    let ledges: Ledge[] = [];
    let words = { left: 0, right: 0, top: 0, bottom: 0 };
    let w = 0;
    let h = 0;
    let clock = Math.random() * 100;
    let frame = 0;
    let last = 0;
    let shown = true;

    /** z: 0 far away, 1 near. Most of the snow is far, small and out of focus. */
    const make = (y = Math.random() * h): Flake => {
      const z = Math.random() ** 2.2;
      const kind = z > 0.42 ? Math.floor(Math.random() * 8) : -1;
      return {
        x: Math.random() * (w + 80) - 40, y, z, kind,
        size: kind < 0 ? 2 + z * 9 + Math.random() * 2 : (8 + (z - 0.42) * 29) * (w < 700 ? 0.8 : 1),
        turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.7,
        tilt: Math.random() * 6.28, flip: 0.3 + Math.random() * 0.7, phase: Math.random() * 6.28,
      };
    };

    const hang = () => {
      wires = [];
      lamps = [];
      // two wires of uneven swags, as a person would hang them
      for (const [step, drop, from] of [[w < 700 ? 170 : 290, 34, -40], [w < 700 ? 230 : 410, 52, -150]]) {
        const wire = new Path2D();
        let x = from;
        wire.moveTo(x, -3);
        while (x < w + 40) {
          const len = step * (0.78 + Math.random() * 0.44);
          const sag = drop * (0.75 + Math.random() * 0.5) * 2;
          wire.quadraticCurveTo(x + len * 0.5, sag, x + len, -3);
          const n = Math.max(3, Math.round(len / 34));
          for (let k = 1; k < n; k++) {
            const t = (k + (Math.random() - 0.5) * 0.35) / n;
            const y = -3 * (1 - t) ** 2 + 2 * t * (1 - t) * sag - 3 * t * t;
            lamps.push({ x: x + len * t, y: y + 2, phase: Math.random() * 6.28, pace: 0.35 + Math.random() * 0.8, size: 0.75 + Math.random() * 0.5 });
          }
          x += len;
        }
        wires.push(wire);
      }
    };

    const drawHeap = (l: Ledge) => {
      const n = l.heap.length;
      const step = (l.right - l.left) / (n - 1);
      ctx.beginPath();
      ctx.moveTo(l.left - 1, l.top + 3);
      for (let k = 0; k < n; k++) ctx.lineTo(l.left + k * step, l.top - l.heap[k]);
      ctx.lineTo(l.right + 1, l.top + 3);
      const paint = ctx.createLinearGradient(0, l.top - l.max, 0, l.top + 2);
      paint.addColorStop(0, "#ffffff");
      paint.addColorStop(1, "#c3cce6");
      ctx.fillStyle = paint;
      ctx.globalAlpha = 0.96;
      ctx.fill();
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const x = f.x + Math.sin(clock * 0.7 + f.phase) * (4 + f.z * 16);
        const faint = x > words.left && x < words.right && f.y > words.top && f.y < words.bottom ? 0.22 : 1;
        if (f.kind < 0 || !crystals.complete || !crystals.naturalWidth) {
          ctx.globalAlpha = (0.35 + f.z) * faint;
          ctx.drawImage(flake, x - f.size, f.y - f.size, f.size * 2, f.size * 2);
          continue;
        }
        // a crystal tumbles: it is seen flat, then almost edge-on
        const lean = 0.35 + 0.65 * Math.abs(Math.cos(f.tilt));
        const c = Math.cos(f.turn) * dpr;
        const s = Math.sin(f.turn) * dpr;
        ctx.setTransform(c, s, -s * lean, c * lean, x * dpr, f.y * dpr);
        ctx.globalAlpha = 0.92 * faint;
        ctx.drawImage(ice, f.kind * CELL, 0, CELL, CELL, -f.size, -f.size, f.size * 2, f.size * 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ledges.forEach(drawHeap);

      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgb(9 12 34 / 0.85)";
      for (const wire of wires) ctx.stroke(wire);
      ctx.globalCompositeOperation = "lighter";
      for (const l of lamps) {
        const on = 0.72 + 0.28 * Math.sin(clock * l.pace + l.phase);
        const r = 25 * l.size;
        ctx.globalAlpha = on;
        ctx.drawImage(glow, l.x - r, l.y - r, r * 2, r * 2);
        ctx.fillStyle = "#fff3d6";
        ctx.beginPath();
        ctx.ellipse(l.x, l.y, 1.5 * l.size, 2.3 * l.size, 0, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const settle = (f: Flake, before: number) => {
      for (const l of ledges) {
        if (f.x <= l.left || f.x >= l.right || before > l.top || f.y < l.top) continue;
        const n = l.heap.length;
        const at = Math.round(((f.x - l.left) / (l.right - l.left)) * (n - 1));
        for (let k = Math.max(0, at - 5); k <= Math.min(n - 1, at + 5); k++) {
          // rounded off towards both ends of the ledge
          const room = l.max * Math.min(1, Math.sqrt(Math.min(k, n - 1 - k) / 4));
          l.heap[k] += Math.max(0, room - l.heap[k]) * 0.05 * (1 - Math.abs(k - at) / 6);
        }
        return true;
      }
      return false;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      // slow gusts, never twice the same
      const wind = Math.sin(clock * 0.23) * 14 + Math.sin(clock * 0.071 + 2) * 18;
      for (let k = 0; k < flakes.length; k++) {
        const f = flakes[k];
        const before = f.y;
        f.y += (13 + f.z * 52) * dt;
        f.x += wind * (0.25 + f.z) * dt;
        f.turn += f.spin * dt;
        f.tilt += f.flip * dt;
        if (f.y > h + 30 || settle(f, before)) flakes[k] = make(-30);
        else if (f.x > w + 45) f.x = -40;
        else if (f.x < -45) f.x = w + 40;
      }
      draw();
      run();
    };
    const run = () => {
      if (!frame && shown && !still.current && !calm.matches) frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (still.current || calm.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        last = performance.now();
        run();
      }
    };

    const measure = () => {
      const box = el.getBoundingClientRect();
      const near = (r: DOMRect) => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top });
      const wide = el.clientWidth !== w;
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const scene = el.closest("section");
      const copy = scene?.querySelector(".hero-copy");
      if (copy) words = near(copy.getBoundingClientRect());
      ledges = [...(scene?.querySelectorAll<HTMLElement>("[data-ledge]") ?? [])].map((item, i) => {
        const r = near(item.getBoundingClientRect());
        const n = Math.max(12, Math.round((r.right - r.left) / 5));
        const max = Number(item.dataset.ledge);
        const old = ledges[i]?.heap;
        // some snow has already fallen before the visitor came
        const heap = old?.length === n ? old : Float32Array.from({ length: n }, (_, k) => max * (0.3 + 0.12 * Math.sin(k * 0.31 + i) + 0.1 * Math.sin(k * 0.083)) * Math.min(1, Math.sqrt(Math.min(k, n - 1 - k) / 4)));
        return { left: r.left, right: r.right, top: r.top, heap, max };
      });
      if (wide) {
        if (!behind) hang();
        flakes = Array.from({ length: Math.round(behind ? Math.min(90, (w * h) / 11000) : Math.min(170, Math.max(35, (w * h) / 6200))) }, () => make());
      }
      draw();
      run();
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    crystals.onload = () => {
      if (behind) ice = tint(crystals, crystals.naturalWidth, crystals.naturalHeight);
      draw();
    };
    // the words slide in when the page opens, so the ledges are measured once more after that
    const later = setTimeout(measure, 1200);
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
      clearTimeout(later);
      size.disconnect();
      seen.disconnect();
      calm.removeEventListener("change", onCalm);
      wake.current = () => {};
    };
  }, [behind]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      data-testid={behind ? "snow" : "winter"}
      className={`pointer-events-none inset-0 h-full w-full print:hidden ${behind ? "fixed -z-10" : "absolute"}`}
    />
  );
}
