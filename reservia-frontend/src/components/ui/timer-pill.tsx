"use client";

import { formatClock } from "@/lib/format";
import { rules } from "@/lib/rules";
import { useCountdown } from "./use-countdown";

const radius = 15;
const around = 2 * Math.PI * radius;

type TimerPillProps = {
  seconds: number;
  onEnd?: () => void;
  className?: string;
};

export function TimerPill({ seconds, onEnd, className = "" }: TimerPillProps) {
  const left = useCountdown(seconds, onEnd);
  const share = Math.min(1, left / (rules.holdMinutes * 60));
  const isLastMinute = left < 60;

  return (
    <p
      role="timer"
      className={`flex w-fit items-center gap-3 rounded-full py-1.5 pr-5 pl-2 ${isLastMinute ? "bg-warning-soft text-warning" : "bg-brand-soft text-brand-ink"} ${className}`}
    >
      <svg viewBox="0 0 36 36" aria-hidden className="size-9 -rotate-90">
        <circle
          cx={18}
          cy={18}
          r={radius}
          fill="none"
          strokeWidth={4}
          className="stroke-current opacity-20"
        />
        <circle
          cx={18}
          cy={18}
          r={radius}
          fill="none"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={around}
          strokeDashoffset={around * (1 - share)}
          className="stroke-current transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="font-mono font-semibold tabular-nums">
        {formatClock(left)}
      </span>
      <span className="-ml-1 text-label font-semibold">left</span>
    </p>
  );
}
