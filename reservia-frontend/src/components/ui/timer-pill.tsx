"use client";

import { formatClock } from "@/lib/format";
import { rules } from "@/lib/rules";
import { Ring } from "./ring";
import { useCountdown } from "./use-countdown";

type TimerPillProps = {
  seconds: number;
  onEnd?: () => void;
  className?: string;
};

export function TimerPill({ seconds, onEnd, className = "" }: TimerPillProps) {
  const left = useCountdown(seconds, onEnd);
  const isLastMinute = left < 60;

  return (
    <p
      role="timer"
      className={`flex w-fit items-center gap-3 rounded-full py-1.5 pr-5 pl-2 ${isLastMinute ? "bg-warning-soft text-warning" : "bg-brand-soft text-brand-ink"} ${className}`}
    >
      <Ring share={left / (rules.holdMinutes * 60)} />
      <span className="font-mono font-semibold tabular-nums">
        {formatClock(left)}
      </span>
      <span className="-ml-1 text-label font-semibold">left</span>
    </p>
  );
}
