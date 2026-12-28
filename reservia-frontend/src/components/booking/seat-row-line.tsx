import { memo } from "react";
import type { SeatRow, ShownSeat } from "@/lib/seat-rows";
import { SeatLook } from "./seat-look";

type SeatRowLineProps = {
  row: SeatRow;
  aisleAfter: number;
  tabStop: number | null;
  mine: string;
  canPickBlocked: boolean;
  label?: "seatNumber" | "columnNumber";
};

function seatName(seat: ShownSeat, mine: string) {
  const state = seat.availability === "Held by you" ? mine : seat.availability;
  return `Seat ${seat.seatNumber}, ${state}${seat.isAccessible ? ", wheelchair" : ""}`;
}

function markStyle(seat: ShownSeat) {
  if (seat.mark === "busy") return "animate-pulse";
  if (seat.mark === "refused") {
    return "motion-safe:animate-seat-shake outline-2 outline-offset-1 outline-danger";
  }
  return seat.availability === "Held by you"
    ? "motion-safe:animate-seat-pop"
    : "";
}

export const SeatRowLine = memo(function SeatRowLine({
  row,
  aisleAfter,
  tabStop,
  mine,
  canPickBlocked,
  label,
}: SeatRowLineProps) {
  return (
    <div
      role="group"
      aria-label={`Row ${row.letter}`}
      className="col-span-full grid grid-cols-subgrid"
    >
      <span
        aria-hidden
        className="self-center font-mono text-[0.6875rem] text-ink-muted"
      >
        {row.letter}
      </span>
      {row.seats.map((seat) => (
        <button
          key={seat.id}
          type="button"
          data-seat={seat.id}
          tabIndex={seat.id === tabStop ? 0 : -1}
          aria-label={seatName(seat, mine)}
          aria-pressed={seat.availability === "Held by you"}
          aria-disabled={
            seat.availability === "Unavailable" ||
            (seat.availability === "Blocked" && !canPickBlocked) ||
            undefined
          }
          aria-busy={seat.mark === "busy" || undefined}
          style={{
            gridColumnStart:
              seat.columnNumber + (seat.columnNumber > aisleAfter ? 2 : 1),
          }}
          className="aspect-square cursor-pointer rounded-md p-[8%] aria-disabled:cursor-not-allowed"
        >
          <SeatLook
            availability={seat.availability}
            isAccessible={seat.isAccessible}
            label={label && seat[label]}
            className={`size-full in-data-[view=3d]:shadow-[0_0.35em_0_rgb(0_0_0/0.35)] ${markStyle(seat)}`}
          />
        </button>
      ))}
    </div>
  );
});
