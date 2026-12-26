import type { Hold } from "./api/types";

export type HeldSeat = {
  holdId: number;
  seatId: number;
  seatNumber: string;
  bookingId: number | null;
  seconds: number;
  endsAt: number;
};

export function toHeldSeat(hold: Hold): HeldSeat {
  return {
    holdId: hold.id,
    seatId: hold.seat.id,
    seatNumber: hold.seat.seatNumber,
    bookingId: hold.bookingId,
    seconds: hold.remainingSeconds,
    endsAt: Date.now() + hold.remainingSeconds * 1000,
  };
}

export function withTimeLeft(held: HeldSeat[]): HeldSeat[] {
  return held.map((seat) => ({
    ...seat,
    seconds: Math.max(0, Math.ceil((seat.endsAt - Date.now()) / 1000)),
  }));
}

export function firstToEnd(held: HeldSeat[]) {
  return held.toSorted((one, other) => one.endsAt - other.endsAt)[0];
}
