import { useId } from "react";
import { eventTypes } from "@/components/events/event-types";
import type { EventType } from "@/lib/api/types";
import { aisleAfter, rowName } from "@/lib/seat-rows";

type HallPreviewProps = {
  seats: number;
  seatsInRow: number;
  type: EventType;
};

export function HallPreview({ seats, seatsInRow, type }: HallPreviewProps) {
  const id = useId();
  const isReady = seats > 0 && seatsInRow > 0;
  const columns = isReady ? Math.min(seats, seatsInRow) : 1;
  const rows = isReady ? Math.ceil(seats / columns) : 0;
  const fullRows = isReady ? Math.floor(seats / columns) : 0;
  const rest = seats - fullRows * columns;
  const aisle = aisleAfter(columns, type);
  const halves = [
    { first: 0, count: aisle, x: 0 },
    { first: aisle, count: columns - aisle, x: aisle + 1 },
  ].filter(({ count }) => count > 0);
  const width = columns + (halves.length - 1);

  return (
    <div className="flex flex-col items-center gap-4">
      <span
        aria-hidden
        className="h-2 w-3/5 rounded-full bg-line-strong"
      />
      <span className="font-mono text-xs tracking-[0.25em] text-ink-muted uppercase">
        {eventTypes[type].front}
      </span>
      {isReady && (
        <svg
          aria-hidden
          viewBox={`0 0 ${width * 10} ${rows * 10}`}
          className="max-h-64 w-full transform-[perspective(50rem)_rotateX(35deg)] motion-safe:animate-map-in"
        >
          <defs>
            <pattern
              id={id}
              width={10}
              height={10}
              patternUnits="userSpaceOnUse"
            >
              <rect
                x={1.2}
                y={1.2}
                width={7.6}
                height={7.6}
                rx={1.8}
                strokeWidth={0.8}
                className="fill-surface stroke-success"
              />
            </pattern>
          </defs>
          {halves.map(({ first, count, x }) => (
            <g key={first} fill={`url(#${id})`}>
              <rect
                x={x * 10}
                width={count * 10}
                height={fullRows * 10}
              />
              <rect
                x={x * 10}
                y={fullRows * 10}
                width={Math.min(count, Math.max(0, rest - first)) * 10}
                height={rest > 0 ? 10 : 0}
              />
            </g>
          ))}
        </svg>
      )}
      <p role="status" className="text-center text-label font-semibold">
        {isReady
          ? `${seats} ${seats === 1 ? "seat" : "seats"}, ${rows === 1 ? "row A" : `rows A to ${rowName(rows - 1)}`}`
          : "Type the number of seats"}
      </p>
    </div>
  );
}
