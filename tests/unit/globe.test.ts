import { describe, expect, it } from "vitest";
import { HOME, MARKETS, MARKET_IDS, TASHKENT, hidden, landDots, marketLight, rotation, route, turn, vector } from "../../src/lib/globe";

const dots = landDots();
const near = (lat: number, lon: number) => {
  const [x, y, z] = vector(lat, lon);
  let best = -1;
  for (let i = 0; i < dots.length; i += 3) best = Math.max(best, dots[i] * x + dots[i + 1] * y + dots[i + 2] * z);
  return (Math.acos(Math.min(1, best)) * 180) / Math.PI;
};

describe("dotted globe", () => {
  it("has dots on land and none in the open sea", () => {
    expect(dots.length / 3).toBe(5902);
    for (const { lat, lon } of [TASHKENT, MARKETS.us, MARKETS.eu, MARKETS.cn, { lat: -15, lon: -55 }]) expect(near(lat, lon)).toBeLessThan(1.4);
    for (const [lat, lon] of [[0, -30], [30, -50], [-30, 80], [42, 51]]) expect(near(lat, lon), `${lat} ${lon}`).toBeGreaterThan(1);
  });

  it("turns the chosen place to the middle, north up and east to the right", () => {
    const m = rotation({ lat: 41.3, lon: 69.2 });
    const [x, y, z] = turn(m, ...vector(41.3, 69.2));
    expect([x, y]).toEqual([expect.closeTo(0, 6), expect.closeTo(0, 6)]);
    expect(z).toBeCloseTo(1, 6);
    expect(turn(m, ...vector(60, 69.2))[1]).toBeGreaterThan(0);
    expect(turn(m, ...vector(41.3, 90))[0]).toBeGreaterThan(0);
  });

  it("keeps Tashkent and every market on the near side in every view, sway included", () => {
    for (const view of [HOME, ...MARKET_IDS.map((id) => MARKETS[id].view)]) {
      for (const [dLat, dLon] of [[0, 0], [1.5, 6], [1.5, -6], [-1.5, 6], [-1.5, -6]]) {
        const m = rotation({ lat: view.lat + dLat, lon: view.lon + dLon });
        for (const place of [TASHKENT, ...MARKET_IDS.map((id) => MARKETS[id])]) {
          expect(turn(m, ...vector(place.lat, place.lon))[2], JSON.stringify({ view, dLat, dLon, place })).toBeGreaterThan(0.04);
        }
      }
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

  it("lights the land of one market only", () => {
    const light = marketLight(dots);
    for (let i = 0; i < dots.length; i += 3) expect([light[i], light[i + 1], light[i + 2]].filter((k) => k > 0).length).toBeLessThan(2);
  });
});
