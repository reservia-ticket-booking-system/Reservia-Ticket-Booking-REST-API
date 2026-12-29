import { Accessibility, CircleCheck, X, type LucideIcon } from "lucide-react";
import type { SeatAvailability } from "@/lib/api/types";

export const seatLooks: Record<
  SeatAvailability,
  { style: string; icon?: LucideIcon }
> = {
  Available: { style: "border border-success bg-surface text-success" },
  "Held by you": { style: "bg-brand text-on-brand", icon: CircleCheck },
  Unavailable: { style: "bg-seat-unavailable text-surface" },
  Blocked: { style: "bg-seat-blocked text-surface", icon: X },
};

type SeatLookProps = {
  availability: SeatAvailability;
  isAccessible?: boolean;
  label?: string | number;
  className?: string;
};

export function SeatLook({
  availability,
  isAccessible = false,
  label,
  className = "",
}: SeatLookProps) {
  const { style, icon } = seatLooks[availability];
  const Icon = icon ?? (isAccessible ? Accessibility : undefined);

  return (
    <span
      aria-hidden
      className={`grid place-items-center ${label ? "place-content-center" : ""} rounded-[22%] transition-colors duration-280 ${style} ${className}`}
    >
      {Icon && <Icon className={label ? "size-[calc(var(--seat)*0.36)]" : "size-3/5"} />}
      {label && (
        <span
          className={`leading-none font-semibold ${Icon ? "text-(length:--small-label)" : "text-(length:--label)"}`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
