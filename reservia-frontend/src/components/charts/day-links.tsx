import { ChipLink } from "@/components/ui/chip-link";
import { dayRanges, usualDays } from "@/lib/chart-days";
import { linkWith } from "@/lib/own-event-views";

type DayLinksProps = { path: string; days: number };

export function DayLinks({ path, days }: DayLinksProps) {
  return (
    <nav aria-label="Time" className="flex flex-wrap gap-2">
      {dayRanges.map((range) => (
        <ChipLink
          key={range}
          active={range === days}
          href={linkWith(path, {
            days: range === usualDays ? undefined : range,
          })}
        >
          {range} days
        </ChipLink>
      ))}
    </nav>
  );
}
