"use client";

import { useState, type KeyboardEvent } from "react";
import type { BusyHour } from "@/lib/api/types";
import { formatHour } from "@/lib/format";
import { toWeek } from "@/lib/week";
import { ChartTip } from "./chart-tip";

const levels = [
  "bg-chart-grid",
  "bg-brand/25",
  "bg-brand/50",
  "bg-brand/75",
  "bg-brand",
];

const moves: Record<string, [number, number]> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
};

export function HeatGrid({ busyHours }: { busyHours: BusyHour[] }) {
  const [active, setActive] = useState<{ day: number; hour: number } | null>(
    null,
  );
  const week = toWeek(busyHours);
  const most = Math.max(1, ...week.flatMap((day) => day.hours));
  const wordsFor = (count: number) =>
    `${count} ${count === 1 ? "booking" : "bookings"}`;
  const place = active ?? { day: 0, hour: 0 };

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = moves[event.key];
    if (!step) return;
    event.preventDefault();
    setActive({
      day: Math.min(6, Math.max(0, place.day + step[0])),
      hour: Math.min(23, Math.max(0, place.hour + step[1])),
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[2.25rem_minmax(0,1fr)]">
        <div
          aria-hidden
          className="grid grid-rows-7 items-center text-xs text-ink-muted"
        >
          {week.map(({ name }) => (
            <span key={name}>{name.slice(0, 3)}</span>
          ))}
        </div>
        <div
          role="application"
          tabIndex={0}
          aria-label="Bookings by day and hour. Use the arrow keys."
          onKeyDown={move}
          onFocus={() => setActive(place)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative grid grid-cols-24"
        >
          {week.map(({ name, hours }, day) =>
            hours.map((count, hour) => (
              <span
                key={`${name} ${hour}`}
                onPointerMove={() => setActive({ day, hour })}
                className="h-6 p-px"
              >
                <span
                  className={`block size-full rounded-[3px] ${levels[Math.ceil((count / most) * 4)]} ${active?.day === day && active.hour === hour ? "outline-2 outline-ink" : ""}`}
                />
              </span>
            )),
          )}
          {active && (
            <ChartTip
              x={((active.hour + 0.5) / 24) * 100}
              y={((active.day + 0.5) / 7) * 100}
              value={wordsFor(week[active.day].hours[active.hour])}
              label={`${week[active.day].name}, ${formatHour(active.hour)}`}
            />
          )}
          <p role="status" className="sr-only">
            {active &&
              `${week[active.day].name}, ${formatHour(active.hour)}: ${wordsFor(week[active.day].hours[active.hour])}`}
          </p>
        </div>
      </div>
      <div
        aria-hidden
        className="ml-9 flex justify-between text-xs text-ink-muted"
      >
        {[0, 6, 12, 18, 23].map((hour) => (
          <span key={hour}>{formatHour(hour)}</span>
        ))}
      </div>
      <p className="flex items-center justify-end gap-1.5 text-xs text-ink-muted">
        Few
        {levels.map((level) => (
          <span
            key={level}
            aria-hidden
            className={`h-3 w-5 rounded-[3px] ${level}`}
          />
        ))}
        Many
      </p>
    </div>
  );
}
