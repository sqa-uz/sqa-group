import { describe, expect, it } from "vitest";
import { HOME, MARKETS, MARKET_IDS, TASHKENT, hidden, landDots, marketLight, rotation, route, turn, vector } from "../../src/lib/globe";

const { dots, third } = landDots();
/** Distance in degrees from a place to the nearest dot, itself left out. */
const near = (x: number, y: number, z: number, from = 0, to = dots.length) => {
  let best = -1;
  for (let i = from; i < to; i += 3) {
    const cos = dots[i] * x + dots[i + 1] * y + dots[i + 2] * z;
    if (cos > best && cos < 0.9999999) best = cos;
  }
  return (Math.acos(best) * 180) / Math.PI;
};

describe("dotted globe", () => {
  it("has dots on land and none in the open sea", () => {
    expect(dots.length / 3).toBe(28700);
    for (const { lat, lon } of [TASHKENT, MARKETS.us, MARKETS.eu, MARKETS.cn, { lat: -15, lon: -55 }]) expect(near(...vector(lat, lon))).toBeLessThan(0.7);
    for (const [lat, lon] of [[0, -30], [30, -50], [-30, 80], [42, 51]]) expect(near(...vector(lat, lon)), `${lat} ${lon}`).toBeGreaterThan(1);
  });

  it("keeps the dots evenly apart, in the whole net and in its third for phones", () => {
    for (let i = 0; i < dots.length; i += 3 * 97) expect(near(dots[i], dots[i + 1], dots[i + 2])).toBeGreaterThan(0.58);
    expect(third).toBeGreaterThan(9400);
    expect(third).toBeLessThan(9700);
    for (let i = 0; i < third * 3; i += 3 * 97) expect(near(dots[i], dots[i + 1], dots[i + 2], 0, third * 3)).toBeGreaterThan(0.95);
  });

  it("turns the chosen place to the middle, north up and east to the right", () => {
    const m = rotation({ lat: 41.3, lon: 69.2 });
    const [x, y, z] = turn(m, ...vector(41.3, 69.2));
    expect([x, y]).toEqual([expect.closeTo(0, 6), expect.closeTo(0, 6)]);
    expect(z).toBeCloseTo(1, 6);
    expect(turn(m, ...vector(60, 69.2))[1]).toBeGreaterThan(0);
    expect(turn(m, ...vector(41.3, 90))[0]).toBeGreaterThan(0);
  });

  it("keeps Tashkent and every market on the near side all the way round", () => {
    for (let lon = -180; lon < 180; lon += 5) {
      const m = rotation({ lat: HOME.lat, lon });
      for (const place of [TASHKENT, ...MARKET_IDS.map((id) => MARKETS[id])]) expect(turn(m, ...vector(place.lat, place.lon))[2]).toBeGreaterThan(0.04);
    }
  });

  it("brings the chosen market to the front, with Tashkent in the picture", () => {
    for (const id of MARKET_IDS) {
      const m = rotation(MARKETS[id].view);
      expect(turn(m, ...vector(MARKETS[id].lat, MARKETS[id].lon))[2], id).toBeGreaterThan(0.8);
      const [, y, z] = turn(m, ...vector(TASHKENT.lat, TASHKENT.lon));
      expect(z, id).toBeGreaterThan(0.3);
      expect(y, id).toBeLessThan(0.8);
    }
  });

  it("draws routes that start and land on the ground and rise in between", () => {
    const line = route(vector(TASHKENT.lat, TASHKENT.lon), vector(MARKETS.us.lat, MARKETS.us.lon));
    const heights = line.map((p) => Math.hypot(...p));
    expect(heights[0]).toBeCloseTo(1, 6);
    expect(heights.at(-1)).toBeCloseTo(1, 6);
    expect(Math.max(...heights)).toBeGreaterThan(1.2);
    expect(hidden([0.2, 0.1, -0.9])).toBe(true);
    expect(hidden([1.05, 0.1, -0.2])).toBe(false); // behind, but above the outline
  });

  it("lights a dot fully or not at all, and for one market only", () => {
    const light = marketLight(dots);
    const count = [0, 0, 0];
    for (let i = 0; i < dots.length; i += 3) {
      const own = [light[i], light[i + 1], light[i + 2]];
      expect(own.filter((k) => k === 0).length).toBeGreaterThan(1);
      own.forEach((k, m) => (count[m] += k));
    }
    for (const n of count) expect(n).toBeGreaterThan(400);
    expect(count.every(Number.isInteger)).toBe(true);
  });
});
