"use client";

import { useSyncExternalStore } from "react";

const watchNothing = () => () => {};

export function useIsReady() {
  return useSyncExternalStore(
    watchNothing,
    () => true,
    () => false,
  );
}
