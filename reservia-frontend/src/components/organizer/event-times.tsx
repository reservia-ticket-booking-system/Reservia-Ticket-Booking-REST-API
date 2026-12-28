"use client";

import { useEffect, useRef, useState } from "react";
import { DateTimeField } from "@/components/time/date-time-field";
import { LengthNote } from "@/components/time/length-note";

type Times = { startsAt?: string; endsAt?: string };

type EventTimesProps = {
  saved: Times;
  errors?: Times;
  disabled: boolean;
};

export function EventTimes({ saved, errors, disabled }: EventTimesProps) {
  const box = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Times>({});
  const start = picked.startsAt ?? saved.startsAt ?? "";
  const end = picked.endsAt ?? saved.endsAt ?? "";

  useEffect(() => {
    const form = box.current?.closest("form");
    const forget = () => setPicked({});
    form?.addEventListener("reset", forget);
    return () => form?.removeEventListener("reset", forget);
  }, []);

  return (
    <div ref={box} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <DateTimeField
          label="Starts"
          name="startsAt"
          value={start}
          onChange={(startsAt) => setPicked((old) => ({ ...old, startsAt }))}
          error={picked.startsAt ? undefined : errors?.startsAt}
          disabled={disabled}
        />
        <DateTimeField
          label="Ends"
          name="endsAt"
          value={end}
          onChange={(endsAt) => setPicked((old) => ({ ...old, endsAt }))}
          after={
            start
              ? { time: start, problem: "The end must be after the start." }
              : undefined
          }
          error={picked.endsAt ? undefined : errors?.endsAt}
          disabled={disabled}
        />
      </div>
      <LengthNote start={start} end={end} />
    </div>
  );
}
