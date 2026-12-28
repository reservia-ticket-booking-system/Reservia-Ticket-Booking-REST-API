"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { formatLongDate, fromInputTime } from "@/lib/format";
import {
  addDays,
  addMonths,
  daysIn,
  formatMonth,
  monthOf,
  weekdayNumber,
} from "@/lib/input-time";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const steps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

type CalendarProps = {
  picked: string;
  today: string;
  firstDay: string;
  onPick: (day: string) => void;
};

export function Calendar({ picked, today, firstDay, onPick }: CalendarProps) {
  const grid = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(
    picked > firstDay ? picked : firstDay || today,
  );
  const month = monthOf(active);
  const days = daysIn(month);

  const focusDay = (day: string) =>
    grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus();

  useEffect(() => {
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, []);

  function show(day: string) {
    setActive(day < firstDay ? firstDay : day);
  }

  function move(event: KeyboardEvent<HTMLElement>) {
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const day = addDays(active, step);
    if (day < firstDay) return;
    flushSync(() => setActive(day));
    focusDay(day);
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Month before"
          disabled={month <= monthOf(firstDay)}
          onClick={() => show(`${addMonths(month, -1)}-01`)}
        >
          <ChevronLeft size={20} aria-hidden />
        </Button>
        <p role="status" className="text-card font-semibold">
          {formatMonth(month)}
        </p>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Next month"
          onClick={() => show(`${addMonths(month, 1)}-01`)}
        >
          <ChevronRight size={20} aria-hidden />
        </Button>
      </div>
      <div
        aria-hidden
        className="grid grid-cols-7 text-center text-xs font-semibold text-ink-muted"
      >
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div
        ref={grid}
        role="group"
        aria-label={formatMonth(month)}
        onKeyDown={move}
        className="grid min-h-71 grid-cols-7 content-start gap-1"
      >
        {days.map((day, index) => (
          <button
            key={day}
            type="button"
            data-day={day}
            tabIndex={day === active ? 0 : -1}
            disabled={day < firstDay}
            aria-label={formatLongDate(fromInputTime(`${day}T12:00`))}
            aria-pressed={day === picked}
            aria-current={day === today ? "date" : undefined}
            style={
              index === 0 ? { gridColumnStart: weekdayNumber(day) + 1 } : undefined
            }
            onClick={() => onPick(day)}
            className="h-11 cursor-pointer rounded-control font-semibold transition-colors duration-150 hover:bg-brand-soft disabled:cursor-not-allowed disabled:bg-transparent disabled:font-normal disabled:text-ink-muted disabled:line-through disabled:opacity-50 aria-pressed:bg-brand aria-pressed:text-on-brand aria-[current=date]:ring-1 aria-[current=date]:ring-line-strong"
          >
            {Number(day.slice(8))}
          </button>
        ))}
      </div>
    </div>
  );
}
