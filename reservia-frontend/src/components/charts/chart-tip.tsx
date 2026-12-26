type ChartTipProps = { x: number; y: number; value: string; label: string };

export function ChartTip({ x, y, value, label }: ChartTipProps) {
  const side = x < 25 ? "0%" : x > 75 ? "-100%" : "-50%";
  const isHigh = y < 30;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 w-max max-w-52 rounded-control bg-ink px-3 py-2 text-label text-bg shadow-raised"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(${side}, ${isHigh ? "14px" : "calc(-100% - 14px)"})`,
      }}
    >
      <p className="font-semibold">{value}</p>
      <p className="opacity-80">{label}</p>
    </div>
  );
}
