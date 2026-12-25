"use client";

import { OctagonX } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";

type TextAreaProps = ComponentProps<"textarea"> & {
  label: string;
  maxLength: number;
  hint?: string;
  error?: string;
};

export function TextArea({
  label,
  maxLength,
  hint,
  error,
  defaultValue,
  ...props
}: TextAreaProps) {
  const id = useId();
  const [count, setCount] = useState(String(defaultValue ?? "").length);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        maxLength={maxLength}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-message`}
        onChange={(event) => setCount(event.target.value.length)}
        className="min-h-36 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink aria-invalid:border-danger"
        {...props}
      />
      <p
        id={`${id}-message`}
        className={`flex items-start gap-1.5 text-label ${error ? "text-danger" : "text-ink-muted"}`}
      >
        {error && (
          <OctagonX size={16} aria-hidden className="mt-0.5 shrink-0" />
        )}
        {error ?? hint ?? `${count} of ${maxLength} letters`}
      </p>
    </div>
  );
}
