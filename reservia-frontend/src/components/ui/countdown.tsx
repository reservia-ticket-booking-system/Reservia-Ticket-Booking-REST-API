"use client";

import { formatClock } from "@/lib/format";
import { useCountdown } from "./use-countdown";

type CountdownProps = { seconds: number; onEnd?: () => void };

export function Countdown({ seconds, onEnd }: CountdownProps) {
  const left = useCountdown(seconds, onEnd);

  return (
    <span role="timer" className="font-mono font-semibold tabular-nums">
      {formatClock(left)}
    </span>
  );
}
