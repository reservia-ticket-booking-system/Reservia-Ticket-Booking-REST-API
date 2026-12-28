import type { EventType, MapSeat } from "./api/types";

export type ShownSeat = MapSeat & { mark?: "busy" | "refused" };

export type SeatRow = { letter: string; seats: ShownSeat[] };

export type SeatChange = Partial<Pick<ShownSeat, "availability" | "mark">>;

export function toRows(seats: MapSeat[]): SeatRow[] {
  const rows = new Map<string, ShownSeat[]>();
  for (const seat of seats) {
    const row = rows.get(seat.rowLetter);
    if (row) row.push(seat);
    else rows.set(seat.rowLetter, [seat]);
  }
  return [...rows].map(([letter, inRow]) => ({ letter, seats: inRow }));
}

export function changeSeats(
  rows: SeatRow[],
  changes: Map<number, SeatChange>,
): SeatRow[] {
  return rows.map((row) =>
    row.seats.some((seat) => changes.has(seat.id))
      ? {
          ...row,
          seats: row.seats.map((seat) => ({ ...seat, ...changes.get(seat.id) })),
        }
      : row,
  );
}

export function changeSeat(rows: SeatRow[], id: number, change: SeatChange) {
  return changeSeats(rows, new Map([[id, change]]));
}

export function countColumns(rows: SeatRow[]) {
  return Math.max(
    1,
    ...rows.flatMap((row) => row.seats.map((seat) => seat.columnNumber)),
  );
}

export function rowName(index: number): string {
  const last = String.fromCharCode(65 + (index % 26));
  return index < 26 ? last : rowName(Math.floor(index / 26) - 1) + last;
}

export function aisleAfter(columns: number, type?: EventType) {
  if (type === "bus" && columns >= 3 && columns <= 5) return 2;
  const isWide = columns >= (type === "bus" ? 6 : 8);
  return isWide ? Math.ceil(columns / 2) : columns;
}
