"use client";

import { useEffect, useRef, useState } from "react";
import { HOME, MARKETS, TASHKENT, rotation, turn, vector, type MarketId } from "@/lib/globe";
import { startGlobe, type GlobeScene } from "@/lib/globeScene";

export type Market = { id: MarketId; name: string; short: string; docs: { name: string; text: string }[] };

/** Position of a place on the resting globe, in globe radii from its centre: the server draws the marks there. */
function place({ lat, lon }: { lat: number; lon: number }) {
  const [x, y] = turn(rotation(HOME), ...vector(lat, lon));
  return { "--x": x.toFixed(4), "--y": (-y).toFixed(4) } as React.CSSProperties;
}

/** Dotted globe with routes from Tashkent, a plate over each market, and the documents of each market below. */
export default function ExportGlobe({ markets, origin }: { markets: Market[]; origin: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const scene = useRef<GlobeScene>(null);
  const [active, setActive] = useState<MarketId | null>(null);

  useEffect(() => {
    if (!stage.current) return;
    const globe = startGlobe(stage.current);
    scene.current = globe;
    return globe.stop;
  }, []);

  const choose = (id: MarketId) => {
    const next = active === id ? null : id;
    setActive(next);
    scene.current?.choose(next);
    // on phones the cards stand in a swiped row: bring the chosen one in
    const card = row.current?.querySelector<HTMLElement>(`[data-market="${id}"]`);
    if (next && row.current && card) row.current.scrollTo({ left: card.offsetLeft - row.current.offsetLeft - 16, behavior: "smooth" });
  };

  return (
    <>
      <div ref={stage} className="globe-stage">
        <div className="globe-ball" />
        {/* land and routes, see lib/globeScene.ts */}
        <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        <canvas aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        <div data-mark="home" className="globe-mark globe-home" style={place(TASHKENT)}>
          <i />
          <span>{origin}</span>
        </div>
        {markets.map((m) => (
          <div key={m.id} data-mark={m.id} className="globe-mark" style={place(MARKETS[m.id])}>
            {/* the pin belongs to the button: visitors press it as well as the plate */}
            <button type="button" className="globe-plate" aria-pressed={active === m.id} onClick={() => choose(m.id)}>
              <span className="globe-pin" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path pathLength={1} d="M3.5 8.5l3 3 6-7" />
                </svg>
              </span>
              <b>{m.name}</b> <small>{m.short}</small>
            </button>
          </div>
        ))}
      </div>
      <div ref={row} className="globe-markets snap-row">
        {markets.map((m) => (
          <section key={m.id} data-market={m.id} data-active={active === m.id}>
            <h3>{m.name}</h3>
            <ul>
              {m.docs.map((d) => (
                <li key={d.name}>
                  <b>{d.name}</b>
                  <span>{d.text}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
