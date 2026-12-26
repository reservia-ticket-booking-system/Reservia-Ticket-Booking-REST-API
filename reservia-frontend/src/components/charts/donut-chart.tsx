import { eventTypes } from "@/components/events/event-types";
import { TypeMark } from "@/components/events/type-mark";
import type { EventType, TypeCount } from "@/lib/api/types";

const radius = 40;
const around = 2 * Math.PI * radius;
const gap = 2;

const strokes: Record<EventType, string> = {
  concert: "stroke-type-concert",
  movie: "stroke-type-movie",
  bus: "stroke-type-bus",
  seminar: "stroke-type-seminar",
  other: "stroke-type-other",
};

function toParts(counts: TypeCount[], total: number) {
  let passed = 0;
  return counts.map(({ type, tickets }) => {
    const start = passed;
    passed += tickets / total;
    return { type, tickets, start, share: tickets / total };
  });
}

export function DonutChart({ counts }: { counts: TypeCount[] }) {
  const order = Object.keys(eventTypes) as EventType[];
  const sorted = counts.toSorted(
    (one, other) => order.indexOf(one.type) - order.indexOf(other.type),
  );
  const total = sorted.reduce((sum, { tickets }) => sum + tickets, 0);
  const parts = toParts(sorted, total);
  const space = parts.length > 1 ? gap : 0;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative size-40">
        <svg aria-hidden viewBox="0 0 100 100" className="size-full -rotate-90">
          {parts.map(({ type, tickets, start, share }) => (
            <circle
              key={type}
              cx={50}
              cy={50}
              r={radius}
              fill="none"
              strokeWidth={15}
              strokeDasharray={`${Math.max(0.5, share * around - space)} ${around}`}
              strokeDashoffset={-start * around}
              className={strokes[type]}
            >
              <title>{`${eventTypes[type].name}: ${tickets}`}</title>
            </circle>
          ))}
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold">{total}</span>
          <span className="text-label text-ink-muted">tickets</span>
        </p>
      </div>
      <ul className="flex w-full flex-col gap-2.5 text-label">
        {parts.map(({ type, tickets, share }) => (
          <li key={type} className="flex items-center gap-3">
            <TypeMark type={type} />
            <span className="flex-1">{eventTypes[type].name}</span>
            <span className="text-ink-muted tabular-nums">{tickets}</span>
            <span className="w-11 text-right font-semibold tabular-nums">
              {Math.round(share * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
