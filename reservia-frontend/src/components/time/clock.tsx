"use client";

import { useEffect, useRef } from "react";
import type { Half } from "@/lib/input-time";

export type PickedTime = {
  hour: number | null;
  minute: string;
  typed: string;
  half: Half | null;
};

const hours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const minutes = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, "0"),
);
const halves: { half: Half; text: string }[] = [
  { half: "AM", text: "Midnight to noon" },
  { half: "PM", text: "Noon to midnight" },
];

const choice =
  "cursor-pointer rounded-control border border-line-strong bg-surface font-semibold transition-colors duration-150 hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand";

type ClockProps = {
  time: PickedTime;
  onChange: (change: Partial<PickedTime>) => void;
};

export function Clock({ time, onChange }: ClockProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const button =
      box.current?.querySelector<HTMLElement>("[aria-pressed=true]") ??
      box.current?.querySelector<HTMLElement>("button");
    button?.focus();
  }, []);

  return (
    <div ref={box} className="flex w-full flex-col gap-3">
      <div role="group" aria-label="Hour" className="flex flex-col gap-1.5">
        <p aria-hidden className="text-label font-semibold">
          Hour
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {hours.map((hour) => (
            <button
              key={hour}
              type="button"
              aria-pressed={hour === time.hour}
              onClick={() => onChange({ hour })}
              className={`h-10 ${choice}`}
            >
              {hour}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Minute" className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <p aria-hidden className="text-label font-semibold">
            Minute
          </p>
          <label className="flex items-center gap-2 text-label text-ink-muted">
            Other minute
            <input
              value={time.typed}
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              placeholder="48"
              onChange={(change) => {
                const typed = change.target.value.replace(/\D/g, "");
                if (Number(typed) < 60) onChange({ typed });
              }}
              className="h-10 w-14 rounded-control border border-line-strong bg-surface text-center text-base text-ink placeholder:text-ink-muted/60"
            />
          </label>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {minutes.map((minute) => (
            <button
              key={minute}
              type="button"
              aria-pressed={!time.typed && minute === time.minute}
              onClick={() => onChange({ minute, typed: "" })}
              className={`h-10 ${choice}`}
            >
              {minute}
            </button>
          ))}
        </div>
      </div>
      <div
        role="group"
        aria-label="AM or PM"
        className="grid grid-cols-2 gap-1.5"
      >
        {halves.map(({ half, text }) => (
          <button
            key={half}
            type="button"
            aria-pressed={half === time.half}
            onClick={() => onChange({ half })}
            className={`flex flex-col items-center py-1.5 ${choice}`}
          >
            {half}
            <span className="text-xs font-normal">{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
