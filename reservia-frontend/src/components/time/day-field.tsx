"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDayAndYear, fromInputTime, toInputTime } from "@/lib/format";
import { dayOf } from "@/lib/input-time";
import { Calendar } from "./calendar";
import { PickerField } from "./picker-field";

type DayPickerProps = {
  value: string;
  firstDay: string;
  isFuture: boolean;
  onPick: (day: string) => void;
};

function DayPicker({ value, firstDay, isFuture, onPick }: DayPickerProps) {
  const [today] = useState(() => dayOf(toInputTime(new Date().toISOString())));

  return (
    <div className="flex w-full flex-col gap-3">
      <Calendar
        picked={value}
        today={today}
        firstDay={isFuture && today > firstDay ? today : firstDay}
        onPick={onPick}
      />
      {value && (
        <Button variant="secondary" onClick={() => onPick("")}>
          Any day
        </Button>
      )}
    </div>
  );
}

type DayFieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (day: string) => void;
  firstDay?: string;
  isFuture?: boolean;
  className?: string;
};

export function DayField({
  value,
  onChange,
  firstDay = "",
  isFuture = false,
  ...field
}: DayFieldProps) {
  return (
    <PickerField
      {...field}
      value={value}
      text={value && formatDayAndYear(fromInputTime(`${value}T12:00`))}
      empty="Any day"
      description="Pick a day"
    >
      {(close) => (
        <DayPicker
          value={value}
          firstDay={firstDay}
          isFuture={isFuture}
          onPick={(day) => {
            close();
            onChange(day);
          }}
        />
      )}
    </PickerField>
  );
}

export function FirstDayField() {
  const [from, setFrom] = useState("");
  return (
    <DayField label="From" name="from" value={from} onChange={setFrom} isFuture />
  );
}

type DayRangeProps = {
  from: string;
  to: string;
  isFuture?: boolean;
  className?: string;
};

export function DayRange({ from, to, ...field }: DayRangeProps) {
  const [days, setDays] = useState({ from, to });

  return (
    <>
      <DayField
        {...field}
        label="From"
        name="from"
        value={days.from}
        onChange={(day) =>
          setDays({ from: day, to: days.to < day ? "" : days.to })
        }
      />
      <DayField
        {...field}
        label="To"
        name="to"
        value={days.to}
        firstDay={days.from}
        onChange={(day) => setDays({ ...days, to: day })}
      />
    </>
  );
}
