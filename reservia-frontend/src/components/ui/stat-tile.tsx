import type { LucideProps } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { Card } from "./card";
import { toneSoft, toneText, type Tone } from "./tone";

type StatTileProps = {
  tone: Tone;
  icon: ComponentType<LucideProps>;
  label: string;
  value: string | number;
  note?: ReactNode;
  className?: string;
};

export function StatTile({
  tone,
  icon: Icon,
  label,
  value,
  note,
  className = "",
}: StatTileProps) {
  const isLong = String(value).length > 10;

  return (
    <Card className={`flex flex-col gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          aria-hidden
          className={`grid size-12 place-items-center rounded-control ${toneSoft[tone]} ${toneText[tone]}`}
        >
          <Icon size={20} className="motion-safe:animate-flip-in" />
        </span>
        {note && <span className="text-label text-ink-muted">{note}</span>}
      </div>
      <dl className="@container flex flex-col-reverse gap-1">
        <dt className="text-label text-ink-muted">{label}</dt>
        <dd
          className={`leading-8 font-bold tabular-nums ${isLong ? "text-[min(1.5rem,11cqw)]" : "text-[min(1.5rem,16cqw)]"}`}
        >
          {value}
        </dd>
      </dl>
    </Card>
  );
}
