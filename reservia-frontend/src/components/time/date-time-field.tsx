"use client";

import { formatDayPart, formatPicked } from "@/lib/input-time";
import { PickerField } from "./picker-field";
import { TimePicker, type Limit } from "./time-picker";

type DateTimeFieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  after?: Limit;
  hint?: string;
  error?: string;
  disabled?: boolean;
};

export function DateTimeField({
  value,
  onChange,
  after,
  hint,
  ...field
}: DateTimeFieldProps) {
  const dayPart = value && formatDayPart(value);

  return (
    <PickerField
      {...field}
      value={value}
      text={value && formatPicked(value)}
      empty="Pick day and time"
      description="The time in Bangladesh"
      message={hint ? `${dayPart}. ${hint}` : dayPart}
    >
      {(close) => (
        <TimePicker
          value={value}
          after={after}
          onDone={(picked) => {
            close();
            onChange(picked);
          }}
        />
      )}
    </PickerField>
  );
}
