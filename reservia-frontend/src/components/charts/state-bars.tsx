import type { LucideProps } from "lucide-react";
import type { ComponentType } from "react";
import { toneText, type Tone } from "@/components/ui/tone";

export type StateBar = {
  name: string;
  note: string;
  count: number;
  tone: Tone;
  icon: ComponentType<LucideProps>;
};

const fills: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-neutral",
  brand: "bg-brand",
};

export function StateBars({ bars }: { bars: StateBar[] }) {
  const most = Math.max(1, ...bars.map(({ count }) => count));

  return (
    <ul className="flex flex-col gap-4">
      {bars.map(({ name, note, count, tone, icon: Icon }) => (
        <li
          key={name}
          className="grid grid-cols-[1.25rem_minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-3 text-label"
        >
          <Icon size={20} aria-hidden className={toneText[tone]} />
          <span>
            {name}
            <span className="block text-xs text-ink-muted tabular-nums">
              {note}
            </span>
          </span>
          <span
            aria-hidden
            className="h-4 overflow-hidden rounded-full bg-surface-raised"
          >
            {count > 0 && (
              <span
                className={`block h-full min-w-1.5 origin-left rounded-full motion-safe:animate-grow-side ${fills[tone]}`}
                style={{ width: `${(count / most) * 100}%` }}
              />
            )}
          </span>
          <span className="min-w-9 text-right font-semibold tabular-nums">
            {count.toLocaleString("en-IN")}
          </span>
        </li>
      ))}
    </ul>
  );
}
