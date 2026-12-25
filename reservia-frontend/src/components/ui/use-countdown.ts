"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

export function useCountdown(seconds: number, onEnd?: () => void) {
  const [left, setLeft] = useState(seconds);
  const deadline = useRef<number | null>(null);
  const finish = useEffectEvent(() => onEnd?.());

  useEffect(() => {
    deadline.current ??= Date.now() + seconds * 1000;
    const end = deadline.current;

    const timer = setInterval(() => {
      const rest = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        clearInterval(timer);
        finish();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  return left;
}
