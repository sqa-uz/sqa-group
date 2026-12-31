import { useSyncExternalStore } from "react";

/** One pause for everything that moves for the New Year: the snow of the page and the strip or footage on top of it. */
let paused = false;
const listeners = new Set<() => void>();

export function setFestivePaused(value: boolean) {
  paused = value;
  listeners.forEach((tell) => tell());
}

export function useFestivePaused() {
  return useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => {
        listeners.delete(tell);
      };
    },
    () => paused,
    () => false,
  );
}
