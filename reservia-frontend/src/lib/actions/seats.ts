"use server";

import { refresh, updateTag } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { eventsTag } from "@/lib/events";
import {
  failedForm,
  problemOf,
  type FormState,
  type Problem,
} from "@/lib/form-state";
import { rules } from "@/lib/rules";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

const callsAtOnce = 5;

export type SeatChange = {
  status?: "available" | "blocked";
  isAccessible?: boolean;
};

export type SeatsAnswer = { done: number[]; problem?: Problem };

async function forEachSeat(
  seatIds: number[],
  work: (id: number) => Promise<unknown>,
): Promise<SeatsAnswer> {
  const waiting = seatIds.slice(0, rules.seatsAtOnce).map(Number);
  const done: number[] = [];
  let problem: Problem | undefined;

  async function workOn() {
    for (let id = waiting.shift(); id; id = waiting.shift()) {
      try {
        await work(id);
        done.push(id);
      } catch (error) {
        problem ??= problemOf(error);
        if (isApiError(error, "TOO_MANY_REQUESTS")) waiting.length = 0;
      }
    }
  }

  await Promise.all(Array.from({ length: callsAtOnce }, workOn));
  updateTag(eventsTag);
  refresh();
  return { done, problem };
}

export async function changeSeats(
  seatIds: number[],
  { status, isAccessible }: SeatChange,
): Promise<SeatsAnswer> {
  return forEachSeat(seatIds, (id) =>
    callAsUser(`/seats/${id}`, {
      method: "PATCH",
      body: { status, isAccessible },
    }),
  );
}

export async function deleteSeats(seatIds: number[]): Promise<SeatsAnswer> {
  return forEachSeat(seatIds, (id) =>
    callAsUser(`/seats/${id}`, { method: "DELETE" }),
  );
}

export async function addSeat(
  eventId: number,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  form.set("row", String(form.get("row") ?? "").trim().toUpperCase());
  const { values, fields, isValid } = checkForm(form, {
    row: "row",
    number: "seatsInRow",
  });
  const isAccessible = form.get("isAccessible") === "on";
  const shown = { ...values, isAccessible: String(isAccessible) };
  if (!isValid) return { values: shown, fields };

  try {
    await callAsUser("/seats", {
      method: "POST",
      body: {
        resourceId: Number(eventId),
        rowLetter: values.row,
        columnNumber: Number(values.number),
        isAccessible,
      },
    });
  } catch (error) {
    return failedForm(error, shown);
  }
  updateTag(eventsTag);
  refresh();
  return { saved: `Seat ${values.row}${values.number} is added.` };
}
