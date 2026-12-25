import { TrendingDown, TrendingUp } from "lucide-react";

type TrendProps = { now: number; before: number };

export function Trend({ now, before }: TrendProps) {
  if (before === 0) return now > 0 ? "none before" : "no change";

  const percent = Math.round(((now - before) / before) * 100);
  if (percent === 0) return "no change";

  const isUp = percent > 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${isUp ? "text-success" : "text-danger"}`}
    >
      <Icon size={16} aria-hidden />
      {Math.abs(percent)}% {isUp ? "up" : "down"}
    </span>
  );
}
