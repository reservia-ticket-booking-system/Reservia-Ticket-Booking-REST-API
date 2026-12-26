"use client";

import { useState } from "react";
import { formatDate, formatDayAndMonth, formatTime } from "@/lib/format";
import styles from "./event-motion.module.css";

type DateLeafProps = { iso: string; tone?: "brand" | "danger" | "neutral" };

const strips = {
  brand: "bg-brand text-on-brand",
  danger: "bg-danger text-on-brand",
  neutral: "bg-surface-raised text-ink-muted",
};

const sheet = `absolute inset-0 overflow-hidden rounded-control border border-line-strong ${styles.sheet}`;

function Sheet({ iso, tone }: Required<DateLeafProps>) {
  const { day, month } = formatDayAndMonth(iso);

  return (
    <span className={`flex flex-col items-center bg-surface text-ink ${sheet}`}>
      <span
        className={`w-full pt-2.5 pb-1 text-center font-mono text-xs font-bold tracking-widest uppercase ${strips[tone]}`}
      >
        {month}
      </span>
      <span className="grid flex-1 place-items-center font-display text-4xl leading-none font-bold">
        {day}
      </span>
      <span className="pb-2 text-xs font-semibold whitespace-nowrap text-ink-muted">
        {formatDate(iso).slice(0, 3)} · {formatTime(iso)}
      </span>
    </span>
  );
}

export function DateLeaf({ iso, tone = "brand" }: DateLeafProps) {
  const [shown, setShown] = useState({ iso, old: "", turns: 0 });

  if (shown.iso !== iso) {
    const isOtherDay = formatDate(shown.iso) !== formatDate(iso);
    setShown({
      iso,
      old: isOtherDay ? shown.iso : shown.old,
      turns: shown.turns + (isOtherDay ? 1 : 0),
    });
  }

  return (
    <span aria-hidden className="block shrink-0 perspective-[700px]">
      <span
        className={`relative block h-28 w-24 sm:h-32 sm:w-28 transform-3d ${styles.pad}`}
      >
        <span className="absolute inset-0 -translate-z-3 rounded-control border border-line-strong bg-surface-raised shadow-raised" />
        <Sheet iso={iso} tone={tone} />
        {shown.old && (
          <span
            key={shown.turns}
            className={`absolute inset-0 ${styles.turned}`}
          >
            <Sheet iso={shown.old} tone={tone} />
            <span className={`rotate-x-180 bg-surface-raised ${sheet}`} />
          </span>
        )}
        <span className="absolute inset-x-6 -top-1.5 flex translate-z-2 justify-between">
          <span className="h-4 w-1.5 rounded-full bg-ink-muted" />
          <span className="h-4 w-1.5 rounded-full bg-ink-muted" />
        </span>
      </span>
    </span>
  );
}
