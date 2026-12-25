import type { LucideProps } from "lucide-react";
import type { ComponentType } from "react";
import { Card } from "./card";
import { toneSoft, toneText, type Tone } from "./tone";

type StatTileProps = {
  tone: Tone;
  icon: ComponentType<LucideProps>;
  label: string;
  value: string | number;
};

export function StatTile({ tone, icon: Icon, label, value }: StatTileProps) {
  return (
    <Card className="flex flex-col gap-3">
      <span
        aria-hidden
        className={`grid size-12 place-items-center rounded-control ${toneSoft[tone]} ${toneText[tone]}`}
      >
        <Icon size={20} />
      </span>
      <dl className="flex flex-col-reverse gap-1">
        <dt className="text-label text-ink-muted">{label}</dt>
        <dd className="text-2xl font-bold tabular-nums">{value}</dd>
      </dl>
    </Card>
  );
}
