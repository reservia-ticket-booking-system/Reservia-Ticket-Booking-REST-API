"use client";

import { CalendarDays, CircleCheck, Clock3 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  formatDayAndYear,
  formatTime,
  fromInputTime,
  toInputTime,
} from "@/lib/format";
import {
  dayOf,
  formatDayPart,
  formatPicked,
  joinTime,
  splitTime,
} from "@/lib/input-time";
import { Calendar } from "./calendar";
import { Clock, type PickedTime } from "./clock";

export type Limit = { time: string; problem: string };

function readTime(value: string): PickedTime {
  if (!value) return { hour: null, minute: "00", typed: "", half: null };
  const { hour, minute, half } = splitTime(value);
  const text = String(minute).padStart(2, "0");
  return minute % 5 === 0
    ? { hour, minute: text, typed: "", half }
    : { hour, minute: "00", typed: text, half };
}

type TimePickerProps = {
  value: string;
  after?: Limit;
  onDone: (value: string) => void;
};

export function TimePicker({ value, after, onDone }: TimePickerProps) {
  const [now] = useState(() => toInputTime(new Date().toISOString()));
  const [step, setStep] = useState<"day" | "time">("day");
  const [day, setDay] = useState(dayOf(value));
  const [time, setTime] = useState(() => readTime(value));

  const limit =
    after && after.time > now
      ? after
      : { time: now, problem: "This time is over. Pick a later one." };
  const { hour, half } = time;
  const picked =
    day && hour && half
      ? joinTime(day, hour, Number(time.typed || time.minute), half)
      : "";
  const problem = picked && picked <= limit.time ? limit.problem : null;

  const parts = [
    {
      name: "day" as const,
      icon: CalendarDays,
      text: day ? formatDayAndYear(fromInputTime(`${day}T12:00`)) : "Day",
    },
    {
      name: "time" as const,
      icon: Clock3,
      text: picked ? formatTime(fromInputTime(picked)) : "Time",
    },
  ];

  return (
    <div className="flex w-full flex-col gap-3">
      <div role="group" aria-label="Day and time" className="grid grid-cols-2 gap-2">
        {parts.map(({ name, icon: Icon, text }) => (
          <button
            key={name}
            type="button"
            disabled={name === "time" && !day}
            aria-current={step === name ? "step" : undefined}
            onClick={() => setStep(name)}
            className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-control bg-surface-raised text-button font-semibold text-ink-muted disabled:cursor-not-allowed aria-[current=step]:bg-brand-soft aria-[current=step]:text-ink aria-[current=step]:ring-2 aria-[current=step]:ring-brand"
          >
            <Icon size={18} aria-hidden />
            {text}
          </button>
        ))}
      </div>
      {step === "day" ? (
        <Calendar
          picked={day}
          today={dayOf(now)}
          firstDay={dayOf(limit.time)}
          onPick={(next) => {
            setDay(next);
            setStep("time");
          }}
        />
      ) : (
        <Clock
          time={time}
          onChange={(change) => setTime((old) => ({ ...old, ...change }))}
        />
      )}
      <p
        role="status"
        className={`min-h-10 text-label ${problem ? "font-semibold text-danger" : "text-ink-muted"}`}
      >
        {problem ??
          (picked ? (
            <>
              <span className="block font-semibold text-ink">
                {formatPicked(picked)}
              </span>
              {formatDayPart(picked)}
            </>
          ) : day ? (
            "Pick the hour, then AM or PM."
          ) : (
            "Pick the day first. Days that are over are closed."
          ))}
      </p>
      {step === "time" && (
        <Button disabled={!picked || problem !== null} onClick={() => onDone(picked)}>
          <CircleCheck size={20} aria-hidden />
          Done
        </Button>
      )}
    </div>
  );
}
