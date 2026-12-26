import { Check } from "lucide-react";
import type { ReactNode } from "react";

const names = ["Seat", "Pay", "Ticket"];

type BookingStepsProps = { current: 1 | 2 | 3; children?: ReactNode };

export function BookingSteps({ current, children }: BookingStepsProps) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-4">
      <ol className="flex w-full max-w-md items-center">
        {names.map((name, index) => {
          const step = index + 1;
          const isDone = step < current;
          const isNow = step === current;
          return (
            <li
              key={name}
              aria-current={isNow ? "step" : undefined}
              className={`flex items-center gap-2.5 text-label font-semibold ${step < 3 ? "flex-1 after:mr-2.5 after:h-0.5 after:flex-1 after:bg-line-strong" : ""} ${isDone ? "text-success" : isNow ? "text-brand-ink" : "text-ink-muted"}`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${isDone ? "bg-success text-surface" : isNow ? "bg-brand text-on-brand" : "border-2 border-line-strong"}`}
              >
                {isDone ? <Check size={18} aria-hidden /> : step}
              </span>
              <span className="max-sm:sr-only">
                {name}
                {isDone && <span className="sr-only">, done</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {children}
    </div>
  );
}
