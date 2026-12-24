import { LAND } from "@/data/globe-land";

/**
 * Geometry of the dotted globe on the home page: no drawing here, so it can be tested.
 * A view is the place that faces the visitor. The projection is orthographic.
 */
export type Vec = [x: number, y: number, z: number];
export type View = { lat: number; lon: number };

const RAD = Math.PI / 180;

/** Unit vector of a place: y points to the north pole, z to 0°N 0°E, x to 0°N 90°E. */
export function vector(lat: number, lon: number): Vec {
  const c = Math.cos(lat * RAD);
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
}

/** Nine numbers that turn the globe so that `view` faces the visitor. */
export function rotation({ lat, lon }: View): number[] {
  const [sa, ca, so, co] = [Math.sin(lat * RAD), Math.cos(lat * RAD), Math.sin(lon * RAD), Math.cos(lon * RAD)];
  return [co, 0, -so, -sa * so, ca, -sa * co, ca * so, sa, ca * co];
}

/** Screen position of a point: x to the right, y up, z towards the visitor (negative = far side). */
export function turn(m: number[], x: number, y: number, z: number): Vec {
  return [m[0] * x + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}

/**
 * The dots stand on an icosahedron blown up to a ball: the same distance to all six neighbours everywhere,
 * and no rings around the poles as rows of latitude would give.
 * N: dots along an edge, 0.65° apart (a multiple of three, see landDots).
 */
const N = 105;
const EDGE = Math.atan(2);
/** The south tip, a ring of five, a ring of five, the north tip. Turned so that most edges, where the rows of dots bend, run through the sea. */
const CORNERS = [
  [-82.251, 0.127],
  [-33.299, -149.051], [-32.057, 133.656], [-23.042, 61.537], [-18.876, -6.859], [-24.893, -75.613],
  [18.876, 173.141], [24.893, 104.387], [33.299, 30.949], [32.057, -46.344], [23.042, -118.463],
  [82.251, -179.873],
].map(([lat, lon]) => vector(lat, lon));
/** The twenty faces in pairs: start corner, its two neighbours, far corner. The pairs share no dots. */
const PAIRS = [1, 2, 3, 4, 5].flatMap((k) => {
  const next = (k % 5) + 1;
  return [[k, 0, k + 5, next], [k + 5, next, 11, next + 5]];
});
const SHARE = Array.from({ length: N + 1 }, (_, i) => Math.sin((i / N) * EDGE));

/**
 * Unit vectors of the land dots, three numbers each. The first `third` of them make an even net of their own
 * with 1.7 times the distance: on a phone the whole net would run together.
 */
export function landDots(): { dots: Float32Array; third: number } {
  const bytes = atob(LAND);
  const some: number[] = [];
  const rest: number[] = [];
  let bit = 0;
  for (const [start, left, right, far] of PAIRS) {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++, bit++) {
        if (!(bytes.charCodeAt(bit >> 3) & (1 << (bit & 7)))) continue;
        const p = CORNERS[start];
        const q = CORNERS[i < j ? right : left];
        const s = CORNERS[far];
        const a = SHARE[N - Math.max(i, j)];
        const b = SHARE[Math.abs(i - j)];
        const c = SHARE[Math.min(i, j)];
        const x = a * p[0] + b * q[0] + c * s[0];
        const y = a * p[1] + b * q[1] + c * s[1];
        const z = a * p[2] + b * q[2] + c * s[2];
        const length = Math.sqrt(x * x + y * y + z * z);
        ((i + j) % 3 ? rest : some).push(x / length, y / length, z / length);
      }
    }
  }
  return { dots: new Float32Array(some.concat(rest)), third: some.length / 3 };
}

/** Shortest way between two places, raised above the ground: the longer the way, the higher. */
export function route(from: Vec, to: Vec, points = 72): Vec[] {
  const angle = Math.acos(Math.min(1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]));
  const lift = 0.07 + 0.13 * angle;
  return Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    const a = Math.sin((1 - t) * angle) / Math.sin(angle);
    const b = Math.sin(t * angle) / Math.sin(angle);
    const h = 1 + lift * Math.sin(Math.PI * t);
    return [(a * from[0] + b * to[0]) * h, (a * from[1] + b * to[1]) * h, (a * from[2] + b * to[2]) * h];
  });
}

/** Behind the globe: on the far side and inside its outline. */
export const hidden = ([x, y, z]: Vec) => z < 0 && x * x + y * y < 1;

/**
 * Where the routes start and end. Europe ends in Mönchengladbach, the seat of the partner AC Inorms GmbH.
 * `view`: how the globe turns when the market is chosen. `land`: centre and radius (degrees) of the dots that light up.
 */
export const TASHKENT = { lat: 41.3, lon: 69.2 };
export const MARKETS = {
  us: { lat: 40.7, lon: -74, view: { lat: 50, lon: -30 }, land: { lat: 41, lon: -94, radius: 24 } },
  eu: { lat: 51.2, lon: 6.4, view: { lat: 48, lon: 34 }, land: { lat: 49, lon: 12, radius: 17 } },
  cn: { lat: 39.9, lon: 116.4, view: { lat: 46, lon: 92 }, land: { lat: 35, lon: 106, radius: 20 } },
} as const;
export type MarketId = keyof typeof MARKETS;
export const MARKET_IDS = Object.keys(MARKETS) as MarketId[];
/** The first view shows Tashkent and all three markets at once. From this height they stay on the near side all the way round. */
export const HOME: View = { lat: 54, lon: 21 };

/**
 * The dots that light up with each market: one number (0 or 1) per dot and market, in the order of MARKET_IDS.
 * Towards the edge of the region fewer and fewer dots take part, so it ends without a line and without a blur.
 */
export function marketLight(dots: Float32Array): Float32Array {
  const lands = MARKET_IDS.map((id) => ({ at: vector(MARKETS[id].land.lat, MARKETS[id].land.lon), edge: MARKETS[id].land.radius * RAD }));
  const out = new Float32Array(dots.length);
  for (let i = 0; i < dots.length; i += 3) {
    lands.forEach(({ at, edge }, m) => {
      const away = Math.acos(Math.min(1, dots[i] * at[0] + dots[i + 1] * at[1] + dots[i + 2] * at[2])) / edge;
      const lot = ((i / 3) * 0.618034) % 1; // spreads evenly and is the same on every visit
      if (lot > (away - 0.55) / 0.45) out[i + m] = 1;
    });
  }
  return out;
}
