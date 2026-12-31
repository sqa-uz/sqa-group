"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import PauseButton from "@/components/public/PauseButton";
import Winter from "@/components/public/Winter";
import { setFestivePaused, useFestivePaused } from "@/lib/festivePause";

/**
 * Background footage for the home hero. Clips play in the given order and
 * cross-fade into each other; a single clip simply loops. The visitor can pause
 * it (WCAG 2.2.2), and it stops by itself while the hero is off screen.
 * `festive` adds the New Year snow and lamps; the same button pauses them.
 */
export default function HeroVideo({ sources, festive = false }: { sources: string[]; festive?: boolean }) {
  const t = useTranslations("common");
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const paused = useFestivePaused();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const video = videos.current[active];
    if (video) video.currentTime = 0;
  }, [active]);

  useEffect(() => {
    const video = videos.current[active];
    if (!video) return;
    if (paused || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.pause();
    // Autoplay can be refused (e.g. data saver); the shaded backdrop still reads fine.
    else video.play().catch(() => {});
  }, [active, paused, visible]);

  const label = t(paused ? "videoPlay" : "videoPause");
  return (
    <>
      <div ref={root} aria-hidden="true" className="absolute inset-0">
        {sources.map((src, i) => (
          <video
            key={src}
            ref={(el) => {
              videos.current[i] = el;
            }}
            className={`hero-video${i === active ? " is-active" : ""}`}
            src={src}
            muted
            playsInline
            loop={sources.length === 1}
            // only the current clip and the next one are fetched
            preload={i === active ? "auto" : i === (active + 1) % sources.length ? "metadata" : "none"}
            onEnded={() => setActive((i + 1) % sources.length)}
          />
        ))}
        <div className="hero-shade" />
        {festive && <Winter paused={paused} />}
      </div>
      <PauseButton paused={paused} label={label} onClick={() => setFestivePaused(!paused)} />
    </>
  );
}
