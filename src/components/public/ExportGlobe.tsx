"use client";

import { useEffect, useRef, useState } from "react";
import { HOME, MARKETS, MARKET_IDS, TASHKENT, rotation, turn, vector, type MarketId } from "@/lib/globe";
import { startGlobe, type GlobeScene } from "@/lib/globeScene";

/** Position of a place on the resting globe, in globe radii from its centre: the server draws the marks there. */
function spot({ lat, lon }: { lat: number; lon: number }) {
  const [x, y] = turn(rotation(HOME), ...vector(lat, lon));
  return { "--x": x.toFixed(4), "--y": (-y).toFixed(4) } as React.CSSProperties;
}

/** Dotted globe that turns slowly, with routes from Tashkent and a plate over each market. A plate brings its market to the front. */
export default function ExportGlobe({ names }: { names: Record<MarketId | "home", string> }) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<GlobeScene>(null);
  const [active, setActive] = useState<MarketId | null>(null);

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    // thousands of dots take a moment to place: that waits until the visitor comes near
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return; // a busy page reports several changes at once
        near.disconnect();
        scene.current = startGlobe(host, () => setActive(null));
      },
      { rootMargin: "700px" }
    );
    near.observe(host);
    return () => {
      near.disconnect();
      scene.current?.stop();
    };
  }, []);

  const choose = (id: MarketId) => {
    const next = active === id ? null : id;
    setActive(next);
    scene.current?.choose(next);
  };

  return (
    <div ref={stage} className="globe-stage">
      <div className="globe-ball" />
      {/* land and routes, see lib/globeScene.ts */}
      <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas aria-hidden="true" className="globe-routes pointer-events-none absolute inset-0 h-full w-full" />
      <div data-mark="home" className="globe-mark globe-home" style={spot(TASHKENT)}>
        <i />
        <span>{names.home}</span>
      </div>
      {MARKET_IDS.map((id) => (
        <div key={id} data-mark={id} className="globe-mark" style={spot(MARKETS[id])}>
          {/* the pin belongs to the button: visitors press it as well as the plate */}
          <button type="button" className="globe-plate" aria-pressed={active === id} onClick={() => choose(id)}>
            <span className="globe-pin" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path pathLength={1} d="M3.5 8.5l3 3 6-7" />
              </svg>
            </span>
            {names[id]}
          </button>
        </div>
      ))}
    </div>
  );
}
