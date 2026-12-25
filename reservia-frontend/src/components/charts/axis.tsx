type AxisProps = { steps: number[] };

export function Axis({ steps }: AxisProps) {
  const highest = steps[steps.length - 1];

  return steps.map((step) => (
    <div
      key={step}
      aria-hidden
      className="absolute inset-x-0 border-t border-chart-grid"
      style={{ bottom: `${(step / highest) * 100}%` }}
    >
      <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-ink-muted tabular-nums">
        {step.toLocaleString("en-IN")}
      </span>
    </div>
  ));
}
