import { HOME, MARKETS, MARKET_IDS, TASHKENT, hidden, landDots, marketLight, rotation, route, turn, vector, type MarketId, type Vec, type View } from "@/lib/globe";
import { plainDots, webglDots } from "@/lib/globeDots";

const FLIGHT = 2300; // ms a paper flies from Tashkent to a market
const PAUSE = 900; // ms between two flights
const WAVE = 1700; // ms a landing ripples through the dots
const ENTRANCE = 70; // degrees the globe turns through when the visitor scrolls to it

export type GlobeScene = { choose: (id: MarketId | null) => void; stop: () => void };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Brings the globe in `host` to life: land on the first canvas, routes on the second, and the marks
 * (elements with data-mark) that follow their places. The .globe-ball element gives its size and position.
 * Runs only while the globe is on screen. Under reduced motion, or without WebGL, the globe stands still
 * and answers to choices and dragging only.
 */
export function startGlobe(host: HTMLElement): GlobeScene {
  const [land, lines] = host.querySelectorAll("canvas");
  const ball = host.querySelector<HTMLElement>(".globe-ball")!;
  const g = lines.getContext("2d")!;
  const dots = landDots();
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
  const { top, bottom } = host.getBoundingClientRect();
  const seenAtOnce = top < window.innerHeight && bottom > 0; // e.g. opened by the menu link #export
  const view = still || seenAtOnce ? { ...HOME } : { lat: HOME.lat - 14, lon: HOME.lon + ENTRANCE };
  const drag = { on: false, x: 0, y: 0, until: 0 };

  function drawRoute(id: MarketId, m: number[]) {
    const line = routes[id].map((p) => turn(m, ...p));
    const px = (p: Vec) => cx + p[0] * r;
    const py = (p: Vec) => cy - p[1] * r;
    g.lineCap = "round";
    g.lineWidth = chosen === id ? 2 : 1.5;
    g.strokeStyle = `rgb(255 255 255 / ${chosen === id ? 0.8 : chosen ? 0.22 : 0.45})`;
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

  function draw() {
    const m = rotation(view);
    paintDots({
      turn: m,
      cx: cx * dpr,
      cy: cy * dpr,
      r: r * dpr,
      pick: MARKET_IDS.map((id) => (chosen === id ? 0.6 : chosen ? 0 : 0.2)) as Vec,
      waves: waves.map((w) => ({ at: w.at, t: Math.min(1, (clock - w.since) / WAVE) })),
    });
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, host.clientWidth, host.clientHeight);
    for (const id of MARKET_IDS) drawRoute(id, m);
    for (const { el, at } of marks) {
      const [x, y, z] = turn(m, ...at);
      el.style.setProperty("--x", x.toFixed(4));
      el.style.setProperty("--y", (-y).toFixed(4));
      el.dataset.far = String(z < 0.04);
    }
  }

  /** Where the globe wants to face now: the resting view or the chosen market, with a slow sway. */
  function goal(): View {
    const to = chosen ? MARKETS[chosen].view : HOME;
    if (still) return to;
    return { lat: to.lat + 1.5 * Math.sin(clock / 5200), lon: to.lon + 6 * Math.sin(clock / 3900) };
  }

  function arrive(id: MarketId) {
    waves.push({ at: ends[id], since: clock });
    const mark = marks.find((m) => m.at === ends[id])!.el;
    mark.classList.remove("is-stamped");
    void mark.offsetWidth; // reflow, so that the stamp plays again
    mark.classList.add("is-stamped");
  }

  function step(now: number) {
    const dt = Math.min(50, now - before);
    before = now;
    clock += dt;
    if (!drag.on && clock > drag.until) {
      const to = goal();
      const pull = 1 - Math.exp(-dt / 480);
      view.lat += (to.lat - view.lat) * pull;
      view.lon += ((((to.lon - view.lon) % 360) + 540) % 360 - 180) * pull;
    }
    if (waves.length && clock - waves[0].since > WAVE) waves.shift();
    if (clock - flight.since > FLIGHT) {
      arrive(flight.id);
      flight = { id: chosen ?? MARKET_IDS[(MARKET_IDS.indexOf(flight.id) + 1) % MARKET_IDS.length], since: clock + PAUSE };
    }
    draw();
    raf = requestAnimationFrame(step);
  }

  const size = new ResizeObserver(() => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    r = ball.offsetWidth / 2;
    cx = ball.offsetLeft + r;
    cy = ball.offsetTop + r;
    for (const canvas of [land, lines]) {
      canvas.width = Math.round(host.clientWidth * dpr);
      canvas.height = Math.round(host.clientHeight * dpr);
    }
    draw();
  });
  size.observe(host);

  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (!entry.isIntersecting || still) return;
    before = performance.now();
    raf = requestAnimationFrame(step);
  });
  seen.observe(host);

  const down = (e: PointerEvent) => {
    if (e.button || (e.target as HTMLElement).closest("button")) return;
    Object.assign(drag, { on: true, x: e.clientX, y: e.clientY });
    host.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag.on) return;
    const degrees = 57.3 / r;
    view.lon -= (e.clientX - drag.x) * degrees * 1.2;
    view.lat = Math.min(80, Math.max(0, view.lat + (e.clientY - drag.y) * degrees * 0.8));
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    if (still) draw();
  };
  const up = () => {
    if (!drag.on) return;
    Object.assign(drag, { on: false, until: clock + 1800 }); // a moment to look before the globe turns back
  };
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up } as const;
  for (const [name, handler] of Object.entries(events)) host.addEventListener(name, handler as EventListener);

  return {
    choose(id) {
      chosen = id;
      drag.until = 0;
      if (still) {
        Object.assign(view, goal());
        draw();
      } else if (id) flight = { id, since: clock + 300 };
    },
    stop() {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      for (const [name, handler] of Object.entries(events)) host.removeEventListener(name, handler as EventListener);
    },
  };
}
