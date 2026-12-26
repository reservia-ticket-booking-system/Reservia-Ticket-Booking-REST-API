"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { niceSteps, pickEvenly } from "@/lib/chart-scale";
import { Axis } from "./axis";
import { ChartTip } from "./chart-tip";

type LinePoint = { label: string; value: number; words: string };

type LineChartProps = {
  label: string;
  points: LinePoint[];
  tone?: "brand" | "success";
};

const colors = {
  brand: { area: "fill-brand/10", line: "stroke-brand", dot: "bg-brand" },
  success: {
    area: "fill-success/10",
    line: "stroke-success",
    dot: "bg-success",
  },
};

export function LineChart({ label, points, tone = "brand" }: LineChartProps) {
  const color = colors[tone];
  const [active, setActive] = useState<number | null>(null);
  const last = points.length - 1;
  const steps = niceSteps(Math.max(...points.map((point) => point.value)));
  const highest = steps[steps.length - 1];
  const xOf = (index: number) => (last === 0 ? 50 : (index / last) * 100);
  const yOf = (value: number) => 100 - (value / highest) * 100;
  const line = points
    .map((point, index) => `${xOf(index)},${yOf(point.value)}`)
    .join(" ");
  const shown = active ?? last;

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setActive(Math.min(last, Math.max(0, Math.round(share * last))));
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, shown + step)));
  }

  return (
    <div
      className={`flex flex-1 flex-col pt-3 pr-2 pb-7 ${highest < 1000 ? "pl-9" : "pl-12"}`}
    >
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={shown}
        aria-valuetext={`${points[shown].label}: ${points[shown].words}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setActive(null)}
        onKeyDown={move}
        onFocus={() => setActive(shown)}
        onBlur={() => setActive(null)}
        className="relative min-h-56 flex-1 touch-pan-y"
      >
        <Axis steps={steps} />
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full origin-bottom overflow-visible motion-safe:animate-grow-up"
        >
          <polygon
            points={`${xOf(0)},100 ${line} ${xOf(last)},100`}
            className={color.area}
          />
          <polyline
            points={line}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className={color.line}
          />
        </svg>
        {active !== null && (
          <span
            aria-hidden
            className="absolute inset-y-0 border-l border-line-strong"
            style={{ left: `${xOf(active)}%` }}
          />
        )}
        <span
          aria-hidden
          className={`absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface ${color.dot}`}
          style={{
            left: `${xOf(shown)}%`,
            top: `${yOf(points[shown].value)}%`,
          }}
        />
        {active !== null && (
          <ChartTip
            x={xOf(active)}
            y={yOf(points[active].value)}
            value={points[active].words}
            label={points[active].label}
          />
        )}
        {pickEvenly(points, 4).map(({ item, index }) => (
          <span
            key={index}
            aria-hidden
            className="absolute top-full mt-2 text-xs whitespace-nowrap text-ink-muted"
            style={{
              left: `${xOf(index)}%`,
              transform: `translateX(${index === 0 ? "0" : index === last ? "-100%" : "-50%"})`,
            }}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
