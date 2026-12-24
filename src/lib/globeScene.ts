import { HOME, MARKETS, MARKET_IDS, TASHKENT, hidden, landDots, marketLight, rotation, route, turn, vector, type MarketId, type Vec, type View } from "@/lib/globe";
import { plainDots, webglDots } from "@/lib/globeDots";

const FLIGHT = 2300; // ms a paper flies from Tashkent to a market
const PAUSE = 900; // ms between two flights
const WAVE = 1700; // ms a landing ripples through the dots
const SPIN = 5; // degrees a second the globe turns by itself: once round in 72 s
const TURN = 1100; // ms the globe takes to turn to the chosen market
const LOOK = 6000; // ms it stays there before it goes on turning
const GLOW = 350; // ms the land of the chosen market takes to light up
const SMALL = 280; // a globe with a smaller radius (px) shows a third of the dots

export type GlobeScene = { choose: (id: MarketId | null) => void; stop: () => void };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Brings the globe in `host` to life: land on the first canvas, routes on the second, and the marks
 * (elements with data-mark) that follow their places. The .globe-ball element gives its size and position.
 * The globe turns slowly by itself. It waits while the visitor points at a plate, drags it or looks at a chosen
 * market; `onFree` tells that the look is over. Under reduced motion, or without WebGL, it stands still.
 */
export function startGlobe(host: HTMLElement, onFree: () => void): GlobeScene {
  const [land, lines] = host.querySelectorAll("canvas");
  const ball = host.querySelector<HTMLElement>(".globe-ball")!;
  const g = lines.getContext("2d")!;
  const { dots, third } = landDots();
  const light = marketLight(dots);
  const gpu = webglDots(land, dots, light);
  const paintDots = gpu ?? plainDots(land, dots, light);
  const still = !gpu || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const start = vector(TASHKENT.lat, TASHKENT.lon);
  const ends = Object.fromEntries(MARKET_IDS.map((id) => [id, vector(MARKETS[id].lat, MARKETS[id].lon)])) as Record<MarketId, Vec>;
  const routes = Object.fromEntries(MARKET_IDS.map((id) => [id, route(start, ends[id])])) as Record<MarketId, Vec[]>;
  const marks = [...host.querySelectorAll<HTMLElement>("[data-mark]")].map((el) => ({
    el,
    at: el.dataset.mark === "home" ? start : ends[el.dataset.mark as MarketId],
  }));

  let [r, cx, cy, dpr] = [0, 0, 0, 1];
  let [raf, before, clock] = [0, 0, 0];
  let chosen: MarketId | null = null;
  let flight = { id: MARKET_IDS[0], since: 1500 };
  const waves: { at: Vec; since: number }[] = [];
  const lit: Vec = [1, 1, 1];
  const view = { ...HOME };
  let way: { from: View; to: View; since: number } | null = null; // the turn to a chosen market
  let drag: { x: number; y: number; turning: boolean } | null = null;
  let [pace, wait] = [0, 0]; // share of the full speed; the clock time until which the globe waits
  let pointed = false; // the mouse or the keyboard is on a plate
  let stale = false; // the land and the marks no longer match the view

  function drawLand() {
    const m = rotation(view);
    const small = r < SMALL;
    paintDots({
      turn: m,
      cx: cx * dpr,
      cy: cy * dpr,
      r: r * dpr,
      dot: (small ? 0.0036 : 0.002) * r * dpr,
      count: small ? third : dots.length / 3,
      lit,
      waves: waves.map((w) => ({ at: w.at, t: Math.min(1, (clock - w.since) / WAVE) })),
    });
    for (const { el, at } of marks) {
      const [x, y, z] = turn(m, ...at);
      el.style.setProperty("--x", x.toFixed(4));
      el.style.setProperty("--y", (-y).toFixed(4));
      el.dataset.far = String(z < 0.04 || y > 0.8); // behind the pole there is no room for a plate
    }
    stale = false;
  }

  function drawRoutes() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, host.clientWidth, host.clientHeight);
    const m = rotation(view);
    for (const id of MARKET_IDS) drawRoute(id, m);
  }

  function drawRoute(id: MarketId, m: number[]) {
    const line = routes[id].map((p) => turn(m, ...p));
    const px = (p: Vec) => cx + p[0] * r;
    const py = (p: Vec) => cy - p[1] * r;
    g.lineCap = "round";
    g.lineWidth = chosen === id ? 2 : 1.5;
    g.strokeStyle = `rgb(255 255 255 / ${chosen === id ? 0.9 : chosen ? 0.3 : 0.6})`;
    g.beginPath();
    line.forEach((p, i) => {
      if (hidden(p)) return;
      if (i && !hidden(line[i - 1])) g.lineTo(px(p), py(p));
      else g.moveTo(px(p), py(p));
    });
    g.stroke();
    if (still || flight.id !== id || clock < flight.since) return;

    // the paper and the bright trail behind it
    const head = ease(Math.min(1, (clock - flight.since) / FLIGHT)) * (line.length - 1);
    g.lineWidth = 2.5;
    for (let i = Math.max(1, Math.floor(head) - 18); i <= head; i++) {
      if (hidden(line[i]) || hidden(line[i - 1])) continue;
      g.strokeStyle = `rgb(255 255 255 / ${1 - (head - i) / 19})`;
      g.beginPath();
      g.moveTo(px(line[i - 1]), py(line[i - 1]));
      g.lineTo(px(line[i]), py(line[i]));
      g.stroke();
    }
    const i = Math.min(line.length - 2, Math.floor(head));
    const at = line[i].map((v, n) => v + (line[i + 1][n] - v) * (head - i)) as Vec;
    if (!hidden(at)) drawPaper(px(at), py(at), 0.18 * Math.sin(clock / 260));
  }

  /** A sheet with a folded corner and two lines of text. */
  function drawPaper(x: number, y: number, angle: number) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = "#fff";
    g.beginPath();
    for (const [a, b] of [[-5.5, -7.5], [2, -7.5], [5.5, -4], [5.5, 7.5], [-5.5, 7.5]]) g.lineTo(a, b);
    g.fill();
    g.strokeStyle = "#10153a";
    g.lineWidth = 1.1;
    g.beginPath();
    for (const line of [-1, 2.5]) {
      g.moveTo(-2.8, line);
      g.lineTo(2.8, line);
    }
    g.stroke();
    g.restore();
  }

  function arrive(id: MarketId) {
    waves.push({ at: ends[id], since: clock });
    const mark = marks.find((m) => m.at === ends[id])!.el;
    mark.classList.remove("is-stamped");
    void mark.offsetWidth; // reflow, so that the stamp plays again
    mark.classList.add("is-stamped");
  }

  /** One frame of the globe's own turning, of the turn to the chosen market and of its light. */
  function follow(dt: number) {
    const free = !way && !drag && !pointed && clock > wait;
    if (free && chosen) {
      chosen = null;
      onFree();
    }
    pace += (Number(free) - pace) * (1 - Math.exp(-dt / 300)); // starts and stops softly
    if (!way && !drag && pace > 0.002) {
      view.lon -= (SPIN * pace * dt) / 1000;
      view.lat += (HOME.lat - view.lat) * pace * (1 - Math.exp(-dt / 1500));
      stale = true;
    }
    if (way) {
      const t = ease(Math.min(1, (clock - way.since) / TURN));
      const { from, to } = way;
      view.lat = from.lat + (to.lat - from.lat) * t;
      view.lon = from.lon + ((((to.lon - from.lon) % 360) + 540) % 360 - 180) * t; // the short way round
      if (t === 1) way = null;
      stale = true;
    }
    MARKET_IDS.forEach((id, i) => {
      const goal = !chosen || chosen === id ? 1 : 0;
      if (lit[i] === goal) return;
      lit[i] = goal ? Math.min(1, lit[i] + dt / GLOW) : Math.max(0, lit[i] - dt / GLOW);
      stale = true;
    });
  }

  function step(now: number) {
    const dt = Math.min(50, now - before);
    before = now;
    clock += dt;
    follow(dt);
    if (waves.length) stale = true;
    if (waves.length && clock - waves[0].since > WAVE) waves.shift();
    if (clock - flight.since > FLIGHT) {
      arrive(flight.id);
      flight = { id: chosen ?? MARKET_IDS[(MARKET_IDS.indexOf(flight.id) + 1) % MARKET_IDS.length], since: clock + PAUSE };
    }
    if (stale) drawLand();
    drawRoutes();
    raf = requestAnimationFrame(step);
  }

  const size = new ResizeObserver(() => {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    r = ball.offsetWidth / 2;
    cx = ball.offsetLeft + r;
    cy = ball.offsetTop + r;
    for (const canvas of [land, lines]) {
      canvas.width = Math.round(host.clientWidth * dpr);
      canvas.height = Math.round(host.clientHeight * dpr);
    }
    drawLand();
    drawRoutes();
  });
  size.observe(host);

  const seen = new IntersectionObserver((entries) => {
    cancelAnimationFrame(raf);
    if (!entries[entries.length - 1].isIntersecting || still) return; // the last one is the state now
    before = performance.now();
    raf = requestAnimationFrame(step);
  });
  seen.observe(host);

  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || (e.target as HTMLElement).closest("button")) return;
    drag = { x: e.clientX, y: e.clientY, turning: false };
  };
  const move = (e: PointerEvent) => {
    // only a real move counts: a plate that drifts under a resting mouse does not stop the globe
    pointed = e.pointerType !== "touch" && !!(e.target as HTMLElement).closest("button");
    if (!drag) return;
    if (!e.buttons) return up(); // the button was let go where the page could not see it
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!drag.turning) {
      // a finger that scrolls the page, or a click with a shaky hand, does not turn the globe
      if (Math.abs(dx) < 6 && (e.pointerType === "touch" || Math.abs(dy) < 6)) return;
      host.setPointerCapture(e.pointerId);
      way = null;
    }
    drag = { x: e.clientX, y: e.clientY, turning: true };
    const degrees = 57.3 / r;
    view.lon -= dx * degrees * 1.2;
    view.lat = Math.min(80, Math.max(0, view.lat + dy * degrees * 0.8));
    stale = true;
    if (!still) return;
    drawLand();
    drawRoutes();
  };
  const up = () => {
    if (drag?.turning) wait = clock + 1500; // a moment to look
    drag = null;
  };
  const leave = () => {
    pointed = false;
  };
  const focus = (e: FocusEvent) => {
    pointed = (e.target as HTMLElement).matches(":focus-visible");
  };
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave, focusin: focus, focusout: leave };
  for (const [name, handler] of Object.entries(events)) host.addEventListener(name, handler as EventListener);

  return {
    choose(id) {
      chosen = id;
      const to = id ? MARKETS[id].view : HOME;
      way = id && { from: { ...view }, to, since: clock };
      wait = id ? clock + LOOK : 0;
      if (id) flight = { id, since: clock + 300 };
      if (!still) return;
      Object.assign(view, to);
      way = null;
      MARKET_IDS.forEach((m, i) => (lit[i] = Number(!id || m === id)));
      drawLand();
      drawRoutes();
    },
    stop() {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      for (const [name, handler] of Object.entries(events)) host.removeEventListener(name, handler as EventListener);
    },
  };
}
