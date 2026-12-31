"use client";

import { useEffect, useRef } from "react";

/** Eight crystals in a row, 128 px each. They were grown by a model of ice growth (Reiter's cellular automaton), not drawn. */
const CRYSTALS = "/images/snow.webp";
const CELL = 128;

type Flake = { x: number; y: number; z: number; size: number; kind: number; turn: number; spin: number; white: number; tilt: number; flip: number; phase: number };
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

/** Blocks that are navy in both themes: snow is white over them. */
const NAVY = ["bg-night", "footer-art", "bg-[#1a2158]"];

/**
 * New Year weather, in two kinds. `snow`: one sheet of falling snow over the whole window, white over navy blocks and
 * blue-grey over light ones. Without it: a string of warm lamps on top of the section and snow that slowly gathers on
 * its `data-ledge` elements. Stands still while paused, off screen and under reduced motion; the sheet of snow then goes
 * away, so that no flake stays on the words.
 */
export default function Winter({ paused, snow = false }: { paused: boolean; snow?: boolean }) {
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
    const tint = (picture: CanvasImageSource, width: number, height: number) => {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const g = c.getContext("2d")!;
      g.drawImage(picture, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#a3b1da";
      g.fillRect(0, 0, width, height);
      return c;
    };
    const grey = tint(soft, 64, 64);
    let greyIce: CanvasImageSource | null = null;

    let flakes: Flake[] = [];
    let wires: Path2D[] = [];
    let lamps: Lamp[] = [];
    let ledges: Ledge[] = [];
    // live lists: they follow the visitor from page to page
    const navy = NAVY.map((name) => document.getElementsByClassName(name));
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
        white: -1, tilt: Math.random() * 6.28, flip: 0.3 + Math.random() * 0.7, phase: Math.random() * 6.28,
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
      if (flakes.length) {
        const dark = document.documentElement.dataset.theme === "dark";
        const fields = dark ? [] : navy.flatMap((list) => [...list]).map((n) => n.getBoundingClientRect()).filter((b) => b.bottom > 0 && b.top < h);
        for (const f of flakes) {
          const x = f.x + Math.sin(clock * 0.7 + f.phase) * (4 + f.z * 16);
          const want = dark || fields.some((b) => f.y > b.top && f.y < b.bottom && x > b.left && x < b.right) ? 1 : 0;
          // the colour turns within a few frames, so a flake is never cut in two at the edge of a block
          f.white = f.white < 0 ? want : f.white + (want - f.white) * 0.2;
          for (const [share, round, ice] of [[f.white, soft, crystals], [1 - f.white, grey, greyIce]] as const) {
            if (share < 0.03) continue;
            if (f.kind < 0 || !ice || !crystals.complete || !crystals.naturalWidth) {
              ctx.globalAlpha = Math.min(1, 0.35 + f.z) * share;
              ctx.drawImage(round, x - f.size, f.y - f.size, f.size * 2, f.size * 2);
              continue;
            }
            // a crystal tumbles: it is seen flat, then almost edge-on
            const lean = 0.35 + 0.65 * Math.abs(Math.cos(f.tilt));
            const c = Math.cos(f.turn) * dpr;
            const s = Math.sin(f.turn) * dpr;
            ctx.setTransform(c, s, -s * lean, c * lean, x * dpr, f.y * dpr);
            ctx.globalAlpha = (ice === crystals ? 0.85 : 0.6) * share; // words stay readable under the snow
            ctx.drawImage(ice, f.kind * CELL, 0, CELL, CELL, -f.size, -f.size, f.size * 2, f.size * 2);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
        }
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

    /** Snow gathers on the ledges little by little, now here, now there. */
    const settle = () => {
      for (const l of ledges) {
        const n = l.heap.length;
        const at = Math.floor(Math.random() * n);
        for (let k = Math.max(0, at - 5); k <= Math.min(n - 1, at + 5); k++) {
          // rounded off towards both ends of the ledge
          const room = l.max * Math.min(1, Math.sqrt(Math.min(k, n - 1 - k) / 4));
          l.heap[k] += Math.max(0, room - l.heap[k]) * 0.02 * (1 - Math.abs(k - at) / 6);
        }
      }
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
        f.y += (13 + f.z * 52) * dt;
        f.x += wind * (0.25 + f.z) * dt;
        f.turn += f.spin * dt;
        f.tilt += f.flip * dt;
        if (f.y > h + 30) flakes[k] = make(-30);
        else if (f.x > w + 45) f.x = -40;
        else if (f.x < -45) f.x = w + 40;
      }
      settle();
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
        if (!snow) hang();
        flakes = snow ? Array.from({ length: Math.round(Math.min(150, Math.max(40, (w * h) / 7500))) }, () => make()) : [];
      }
      draw();
      run();
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    crystals.onload = () => {
      greyIce = tint(crystals, crystals.naturalWidth, crystals.naturalHeight);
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
  }, [snow]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      data-testid={snow ? "snow" : "winter"}
      className={`pointer-events-none inset-0 h-full w-full print:hidden ${snow ? `fixed z-40 transition-opacity duration-300 motion-reduce:hidden ${paused ? "opacity-0" : ""}` : "absolute"}`}
    />
  );
}
