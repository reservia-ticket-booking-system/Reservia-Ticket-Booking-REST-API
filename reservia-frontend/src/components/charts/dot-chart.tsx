"use client";

import { useState } from "react";
import { eventTypes } from "@/components/events/event-types";
import { TypeMark } from "@/components/events/type-mark";
import type { EventType, PricePoint } from "@/lib/api/types";
import { niceSteps } from "@/lib/chart-scale";
import { formatMoney } from "@/lib/format";
import { Axis } from "./axis";
import { ChartTip } from "./chart-tip";

const mostMarks = 24;

export function DotChart({ points }: { points: PricePoint[] }) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const sold = niceSteps(Math.max(...points.map((point) => point.ticketsSold)));
  const prices = niceSteps(Math.max(...points.map((point) => point.price)));
  const xOf = (point: PricePoint) =>
    (point.price / prices[prices.length - 1]) * 100;
  const yOf = (point: PricePoint) =>
    100 - (point.ticketsSold / sold[sold.length - 1]) * 100;
  const active = points.find(({ id }) => id === activeId);
  const types = (Object.keys(eventTypes) as EventType[]).filter((type) =>
    points.some((point) => point.type === type),
  );
  const hasMarks = points.length <= mostMarks;
  const best = points.reduce((top, point) =>
    point.ticketsSold > top.ticketsSold ? point : top,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="pt-3 pr-4 pb-9 pl-9">
        <div className="relative h-52">
          <Axis steps={sold} />
          {points.map((point) => (
            <button
              key={point.id}
              type="button"
              aria-label={`${point.name}: ${point.ticketsSold} tickets sold at ${formatMoney(point.price)}`}
              onPointerEnter={() => setActiveId(point.id)}
              onPointerLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(point.id)}
              onBlur={() => setActiveId(null)}
              className={`absolute grid size-8 -translate-1/2 place-items-center rounded-full ${point.id === activeId ? "z-10" : ""}`}
              style={{ left: `${xOf(point)}%`, top: `${yOf(point)}%` }}
            >
              {hasMarks ? (
                <span className="rounded-full ring-2 ring-surface">
                  <TypeMark type={point.type} />
                </span>
              ) : (
                <span
                  className={`size-3 rounded-full ring-2 ring-surface ${eventTypes[point.type].color}`}
                />
              )}
            </button>
          ))}
          {!active && best.ticketsSold > 0 && (
            <span
              aria-hidden
              className="pointer-events-none absolute max-w-1/2 -translate-y-1/2 truncate rounded-sm bg-surface px-1 text-xs"
              style={{
                top: `${yOf(best)}%`,
                ...(xOf(best) > 50
                  ? { right: `calc(${100 - xOf(best)}% + 1.25rem)` }
                  : { left: `calc(${xOf(best)}% + 1.25rem)` }),
              }}
            >
              {best.name}
            </span>
          )}
          {active && (
            <ChartTip
              x={xOf(active)}
              y={yOf(active)}
              value={`${active.ticketsSold} sold at ${formatMoney(active.price)}`}
              label={active.name}
            />
          )}
          {prices.map((price) => (
            <span
              key={price}
              aria-hidden
              className="absolute top-full mt-5 -translate-x-1/2 text-xs text-ink-muted tabular-nums"
              style={{ left: `${(price / prices[prices.length - 1]) * 100}%` }}
            >
              {price.toLocaleString("en-IN")}
            </span>
          ))}
        </div>
      </div>
      <p className="text-center text-xs text-ink-muted">Price in taka</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-label">
        {types.map((type) => (
          <li key={type} className="flex items-center gap-2">
            <span
              aria-hidden
              className={`size-3 rounded-full ${eventTypes[type].color}`}
            />
            {eventTypes[type].name}
          </li>
        ))}
      </ul>
    </div>
  );
}
