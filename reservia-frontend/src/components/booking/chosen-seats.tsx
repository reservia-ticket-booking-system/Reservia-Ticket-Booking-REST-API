import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import type { HeldSeat } from "@/lib/held-seats";
import { rules } from "@/lib/rules";
import { SeatLook } from "./seat-look";

type ChosenSeatsProps = {
  chosen: HeldSeat[];
  price: number;
  onRemove: (seat: HeldSeat) => void;
  children: ReactNode;
};

export function ChosenSeats({
  chosen,
  price,
  onRemove,
  children,
}: ChosenSeatsProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-card font-semibold">Your seats</h2>
        <p role="status" className="text-label text-ink-muted">
          {chosen.length} of {rules.seatsPerPerson}
        </p>
      </div>
      {chosen.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {chosen.map((seat) => (
            <li
              key={seat.holdId}
              className="flex items-center gap-3 rounded-control bg-brand-soft py-1.5 pr-1.5 pl-3 motion-safe:animate-flip-in"
            >
              <SeatLook availability="Held by you" className="size-8" />
              <span className="font-mono font-semibold">{seat.seatNumber}</span>
              <span className="ml-auto text-label">{formatMoney(price)}</span>
              <Button
                variant="plain"
                size="icon"
                aria-label={`Give seat ${seat.seatNumber} back`}
                onClick={() => onRemove(seat)}
                className="text-ink"
              >
                <X size={20} aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-label text-ink-muted">
          Tap a green seat on the map to keep it.
        </p>
      )}
      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-4">
        <span className="text-label text-ink-muted">Total</span>
        <span className="font-display text-2xl font-bold">
          {formatMoney(price * chosen.length)}
        </span>
      </p>
      {children}
    </Card>
  );
}
