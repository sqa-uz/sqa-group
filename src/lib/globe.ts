/**
 * Geometry of the dotted globe on the home page: no drawing here, so it can be tested.
 * A view is the place that faces the visitor. The projection is orthographic.
 */
export type Vec = [x: number, y: number, z: number];
export type View = { lat: number; lon: number };

const RAD = Math.PI / 180;
/** Degrees between neighbouring dots, and the row the drawing stops at (no Antarctica). */
const STEP = 1.35;
const SOUTH = -57;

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

/** Unit vectors of the land dots, three numbers each, unpacked from one bit per grid point. */
export function landDots(mask = LAND): Float32Array {
  const bytes = atob(mask);
  const out: number[] = [];
  let i = 0;
  for (let row = 0; ; row++) {
    const lat = 90 - STEP / 2 - row * STEP;
    if (lat < SOUTH) break;
    const n = Math.round((360 * Math.cos(lat * RAD)) / STEP);
    for (let j = 0; j < n; j++, i++) {
      // every other row is shifted by half a step, like bricks
      if (bytes.charCodeAt(i >> 3) & (1 << (i & 7))) out.push(...vector(lat, -180 + ((j + (row % 2) / 2) * 360) / n));
    }
  }
  return new Float32Array(out);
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
  us: { lat: 40.7, lon: -74, view: { lat: 52, lon: -4 }, land: { lat: 41, lon: -94, radius: 24 } },
  eu: { lat: 51.2, lon: 6.4, view: { lat: 50, lon: 24 }, land: { lat: 49, lon: 12, radius: 17 } },
  cn: { lat: 39.9, lon: 116.4, view: { lat: 50, lon: 46 }, land: { lat: 35, lon: 106, radius: 20 } },
} as const;
export type MarketId = keyof typeof MARKETS;
export const MARKET_IDS = Object.keys(MARKETS) as MarketId[];
/** The resting view shows Tashkent and all three markets at once. */
export const HOME: View = { lat: 54, lon: 21 };

/** How strongly each dot belongs to each market (0–1): one number per dot and market, in the order of MARKET_IDS. */
export function marketLight(dots: Float32Array): Float32Array {
  const lands = MARKET_IDS.map((id) => ({ at: vector(MARKETS[id].land.lat, MARKETS[id].land.lon), edge: MARKETS[id].land.radius * RAD }));
  const out = new Float32Array(dots.length);
  for (let i = 0; i < dots.length; i += 3) {
    lands.forEach(({ at, edge }, m) => {
      const away = Math.acos(Math.min(1, dots[i] * at[0] + dots[i + 1] * at[1] + dots[i + 2] * at[2]));
      const k = Math.max(0, 1 - away / edge);
      out[i + m] = k * k * (3 - 2 * k);
    });
  }
  return out;
}

/** Land on a 1.35° grid, one bit per point. Source: Natural Earth 1:50m land (public domain). */
const LAND =
  "AAAAAAAAAAAAAIAZAAAA/AsIAABwPwgwAADk/yAABAAAkH8AAAgAADDBHwAQPAYAEAD+AQDAAwAAcHH4AwAE/wYAALwd/AEAxP2PAeAArg0/ABjA//8f4O9pdfgD4CPq///f/P//////f0CBAAAAAP///////z/QgAAAAADk//9/Dg4c4M7//////4D//79CeCAA////////f+D//z9AcACA7////////wPf//8DAwwA4Pv//////8cBuPD/D7gAAAB8+P//////EwAw4P8f+AEAwOj4//////+AAAAB/P8P/gAAwFD+//////8BBwAB4P//8QcAAAjn//////8/wAAAAMD///cfAAA85P///////wMMAAAA+P///g8AAJ//////////HwQAAADg///3PwAAgP3/////////BQAAAADw////IQAAAP7/////////FwAAAAAA+v//fwwAAMD//////////wcAAAAAAPz///8wAACA//////////8/AAAAAACA////vQAAAMD/f/n8/////z8AAAAAAAD///+/AQAAAP7+6fP//////wEAAAAAAID///8PAAAA4J75gef//////8MAAAAAAAD+//8/AAAAAH8QD/D4/////x8AAAAAAAAA////HwAAAAA+RNf/+f////89EAAAAAAAAPz//x8AAAAA8EEk/5//////HwICAAAAAAAA/P//PwAAAADwAcT+P/7///9/GAgAAAAAAADg////AAAAAACCB0j5//////8fwwEAAAAAAADw//9/AAAAAADkDxD6//////8/zAcAAAAAAAAA////AQAAAADwfwDA////////Aw4AAAAAAAAAgP//PwAAAAAA/P8hwP///////w8AAAAAAAAAAAD9/38AAAAAAPD/jyf///////9/EAAAAAAAAAAAQP8/DgAAAAAA/P///3///////38AAAAAAAAAAACA/wEEAAAAAAD+//+ff/7/////fwAAAAAAAAAAAAD6D0AAAAAAAPj////zj///////BwAAAAAAAAAAAID+ARAAAAAAAP/////9h///////AwAAAAAAAAAAAAD5A4AAAAAAAPz////vfwL+////LwAAAAAAAAAAAACAHwAAAAAAAOD//////P/A////fwIAAAAAAAAAAAAAwAegAQAAAAD4//////7/wP/P/w8AAAAAAAAAAAAAAMAPAwYAAAAA8P/////5/wD8h/8JAAAAAAAAACAAAAAAfhgAAwAAAID/////n/8H4D/wjwAAAAAAAAAAAAAAAID/AREAAAAA8P/////jPwD4A/wDEAAAAAAAAAAAAAAAAP8AAAAAAAD4/////+MPAPgB9AcQAAAAAAAAAAAAAAAA8AcAAAAAAPz/////5wcA+ADwDxAAAAAAAAAAAAAAAAAAHwAAAAAA4P////9/BwCABwD/gAIAAAAAAAAAAAAAAADgAAAAAAAA//////8HAAA8AMgHWAAAAAAAAAAAAAAAAAAY2AAAAACA//////9xAAAOAOIAFQAAAAAAAAAAAAAAAAAE9wcAAADA//////8fAIABgBAAAAAAAAAAAAAAAAAAAADY/w8AAADA//////8PAAAFAAEACAAAAAAAAAAAAAAAAADA/w8AAACA//////8PAAAMEAIAGAAAAAAAAAAAAAAAAAAA//8DAAAA/OH///8fAAAAABjAAAAAAAAAAAAAAAAAAAAA/v8PAAAAAAD+//8fAAAAADbAAQAAAAAAAAAAAAAAAAAA+P9/AAAAAADw//9/AAAAAKCBBwAAAAAAAAAAAAAAAAAA8P//AQAAAADA////AAAAAACLPwAAAAAAAAAAAAAAAAAAgP//HwAAAAAA/v//AwAAAABw+AEAAAAAAAAAAAAAAAAAAP7/vwIAAAAA+P//DwAAAACAw2fgAgAAAAAAAAAAAAAAAOD///8AAAAAgP//PwAAAAAAHL4DdEAAAAAAAAAAAAAAAOD///8fAAAAAP7/PwAAAAAAYAAK+A8AAAAAAAAAAAAAAAD/////AQAAAPD//wAAAAAAAAMAAH4IAAAAAAAAAAAAAAD+////BwAAAMD//wEAAAAAAAwAgPgBAAAAAAAAAAAAAAD4////DwAAAID//wMAAAAAAMABAHgDAAAAAAAAAAAAAAD4////BwAAAMD//wEAAAAAAACAAAADAAAAAAAAAAAAAAD4////AQAAAOD//wEAAAAAAAAAAAAAAgAAAAAAAAAAAAD+//8fAAAAAPz/PwAAAAAAAAAAggAAAAAAAAAAAAAAAMD///8BAAAAgP//BwIAAAAAAADwEAAAAAAAAAAAAAAAAPz//w8AAAAA/v8fDAAAAAAAAOzhAAAAAAAAAAAAAAAA4P//PwAAAAD8/z8cAAAAAAAA/McBAAEAAAAAAAAAAADA//8fAAAAAP7/Bw8AAAAAAID/9wAAAAAAAAAAAAAAAMD//wcAAAAA///BAwAAAAAA4P8/AAAAAAAAAAAAAAAA/P9/AAAAAPD/Bx4AAAAAAMD//wMAAAAAAAAAAAAAAPD//wAAAADA/x88AAAAAADw//8HQAAAAAAAAAAAAAD4/z8AAAAA4P8HDgAAAAAA/v//AwAAAAAAAAAAAAAA//8BAAAAAPz/4AAAAAAA4P//PwAAAAAAAAAAAAAA/P8BAAAAAPj/AAAAAAAAwP///wAAAAAAAAAAAAAA+P8BAAAAAPB/AAAAAAAA4P//fwAAAAAAAAAAAACA/z8AAAAAAP8HAAAAAAAA////AwAAAAAAAAAAAAD8fwAAAAAA/A8AAAAAAAD8//8DAAAAAAAAAAAAAP8fAAAAAAD+AQAAAAAAgP//fwAAAAAAAAAAAADg/wEAAAAA4A8AAAAAAAD84/8BAAAAAAAAAAAA4P8AAAAAAPADAAAAAAAAH/A/AAAAAAAAAAAAAPwXAAAAAAAAAAAAAAAAIAD9A4AAAAAAAAAAAPgPAAAAAAAAAAAAAAAAAAD8AAAAAAAAAAAAAP4DAAAAAAAAAAAAAAAAAMAPAAQAAAAAAAAA/AMAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAeAAAAAAAAAAAAAAAAAAACAAEAAAAAAAAAB4AAAAAAAAAAAAAAAAAgAAwAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAEAAAAAAAAgAcAAAAAAAAAAAAAAAAAADAAAAAAAACABwAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAACAAQAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
