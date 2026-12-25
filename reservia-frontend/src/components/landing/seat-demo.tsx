"use client";

import { useState } from "react";
import { SeatMap } from "@/components/booking/seat-map";
import { TimerPill } from "@/components/ui/timer-pill";
import type { MapSeat, SeatAvailability } from "@/lib/api/types";
import { rules } from "@/lib/rules";
import { changeSeat, toRows, type ShownSeat } from "@/lib/seat-rows";
import styles from "./landing.module.css";

const plan = [
  "oooxoxxxooox",
  "xxxxobxoxxxx",
  "oxxxxmmooxxo",
  "xxxobxoxoxxx",
  "xooooxxxxoxb",
  "xooxxxoxxooo",
  "woooxooxoobw",
];

const meanings: Record<string, SeatAvailability> = {
  o: "Available",
  w: "Available",
  m: "Held by you",
  x: "Unavailable",
  b: "Blocked",
};

const demoSeats: MapSeat[] = plan.flatMap((line, row) =>
  [...line].map((mark, column) => {
    const rowLetter = String.fromCharCode(65 + row);
    return {
      id: row * line.length + column + 1,
      seatNumber: `${rowLetter}${column + 1}`,
      rowLetter,
      columnNumber: column + 1,
      isAccessible: mark === "w",
      availability: meanings[mark],
    };
  }),
);

export function SeatDemo() {
  const [rows, setRows] = useState(() => toRows(demoSeats));
  const picked = rows
    .flatMap((row) => row.seats)
    .filter((seat) => seat.availability === "Held by you");

  function pick(seat: ShownSeat) {
    const isMine = seat.availability === "Held by you";
    if (!isMine && picked.length >= rules.seatsPerPerson) return;
    setRows(
      changeSeat(rows, seat.id, {
        availability: isMine ? "Available" : "Held by you",
      }),
    );
  }

  return (
    <div
      className={`flex flex-col gap-5 rounded-card bg-surface p-4 text-ink shadow-raised md:p-6 ${styles.builds}`}
    >
      <SeatMap rows={rows} front="Stage" starts3d onPick={pick} />
      <div className="flex flex-wrap items-center gap-3">
        {picked.length > 0 && (
          <TimerPill
            seconds={rules.holdMinutes * 60 - 18}
            onEnd={() => setRows(toRows(demoSeats))}
          />
        )}
        <p role="status" className="text-label font-semibold">
          {picked.length} of {rules.seatsPerPerson} seats
        </p>
      </div>
    </div>
  );
}
