"use client";

import { useSyncExternalStore } from "react";

const changed = "reservia-gate-count";

function watch(tell: () => void) {
  window.addEventListener(changed, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(changed, tell);
    window.removeEventListener("storage", tell);
  };
}

export function useGateCount(eventId: number) {
  const name = `reservia-gate-${eventId}`;
  const count = useSyncExternalStore(
    watch,
    () => Number(localStorage.getItem(name) ?? 0),
    () => 0,
  );

  function addOne() {
    localStorage.setItem(name, String(count + 1));
    window.dispatchEvent(new Event(changed));
  }

  return { count, addOne };
}
