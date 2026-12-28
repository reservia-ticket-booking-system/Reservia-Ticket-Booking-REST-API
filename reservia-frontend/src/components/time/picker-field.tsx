"use client";

import { CalendarDays, OctagonX } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";

type PickerFieldProps = {
  label: string;
  name: string;
  value: string;
  text: string;
  empty: string;
  description: string;
  message?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  children: (close: () => void) => ReactNode;
};

export function PickerField({
  label,
  name,
  value,
  text,
  empty,
  description,
  message,
  error,
  disabled,
  className = "",
  children,
}: PickerFieldProps) {
  const id = useId();
  const [isOpen, setOpen] = useState(false);

  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <input type="hidden" name={name} value={value} disabled={disabled} />
      <Dialog
        title={label}
        description={<span className="sr-only">{description}</span>}
        open={isOpen}
        onOpenChange={setOpen}
        trigger={
          <button
            id={id}
            type="button"
            disabled={disabled}
            data-invalid={error ? true : undefined}
            aria-describedby={`${id}-value ${id}-message`}
            className="flex h-13 w-full cursor-pointer items-center gap-3 rounded-control border border-line-strong bg-surface px-4 text-left text-base text-ink transition-colors duration-150 hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-50 data-invalid:border-danger"
          >
            <CalendarDays size={20} aria-hidden className="shrink-0" />
            <span
              id={`${id}-value`}
              className={`truncate ${value ? "" : "text-ink-muted"}`}
            >
              {value ? text : empty}
            </span>
          </button>
        }
      >
        {children(() => setOpen(false))}
      </Dialog>
      <p
        id={`${id}-message`}
        className={`flex items-start gap-1.5 text-label empty:hidden ${error ? "text-danger" : "text-ink-muted"}`}
      >
        {error && (
          <OctagonX size={16} aria-hidden className="mt-0.5 shrink-0" />
        )}
        {error ?? message}
      </p>
    </div>
  );
}
