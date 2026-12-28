"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isApiError } from "@/lib/api/client";
import type { Booking, Hold } from "@/lib/api/types";
import { eventsTag } from "@/lib/events";
import {
  failedForm,
  problemOf,
  type FormState,
  type Problem,
} from "@/lib/form-state";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

export type SeatAnswer = { hold?: Hold; problem?: Problem };

export async function holdSeat(seatId: number): Promise<SeatAnswer> {
  try {
    const { data } = await callAsUser<Hold>("/holds", {
      method: "POST",
      body: { seatId },
    });
    return { hold: data };
  } catch (error) {
    return { problem: problemOf(error) };
  }
}

export async function releaseSeat(holdId: number): Promise<SeatAnswer> {
  try {
    await callAsUser(`/holds/${Number(holdId)}`, { method: "DELETE" });
    return {};
  } catch (error) {
    return isApiError(error, "HOLD_ENDED", "NOT_FOUND")
      ? {}
      : { problem: problemOf(error) };
  }
}

export async function startBooking(holdIds: number[]): Promise<SeatAnswer> {
  let bookingId: number;
  try {
    const { data } = await callAsUser<Booking>("/bookings", {
      method: "POST",
      body: { holdIds },
    });
    bookingId = data.id;
  } catch (error) {
    if (!isApiError(error, "HOLD_IN_BOOKING")) {
      return { problem: problemOf(error) };
    }

    const { data: holds } = await callAsUser<Hold[]>("/holds/active");
    const booked = holds.find((hold) => holdIds.includes(hold.id))?.bookingId;
    if (!booked) return { problem: problemOf(error) };
    bookingId = booked;
  }
  updateTag(eventsTag);
  redirect(`/bookings/${bookingId}/pay`);
}

export async function sendPayment(
  bookingId: number,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  form.set(
    "transactionId",
    String(form.get("transactionId") ?? "").trim().toUpperCase(),
  );
  const { values, fields, isValid } = checkForm(form, {
    transactionId: "transactionId",
    senderNumber: "phone",
  });
  if (!isValid) return { fields, values };

  let address = `/bookings/${Number(bookingId)}/result`;
  try {
    const { data } = await callAsUser<{ seatsHeld: boolean }>(
      "/payments/bkash",
      { method: "POST", body: { bookingId, ...values } },
    );
    if (!data.seatsHeld) address += "?seats=gone";
  } catch (error) {
    if (isApiError(error, "TRANSACTION_ID_USED")) {
      return {
        values,
        fields: { transactionId: "This transaction ID is already used." },
      };
    }
    if (!isApiError(error, "BOOKING_NOT_PAYABLE")) {
      return failedForm(error, values);
    }
  }
  redirect(address);
}

export async function payOnline(bookingId: number): Promise<FormState> {
  let address = `/bookings/${Number(bookingId)}/result`;
  try {
    const { data } = await callAsUser<{ url: string }>("/payments/online", {
      method: "POST",
      body: { bookingId },
      longestWait: 15_000,
    });
    address = data.url;
  } catch (error) {
    if (!isApiError(error, "BOOKING_NOT_PAYABLE", "BOOKING_EXPIRED")) {
      return failedForm(error);
    }
  }
  redirect(address);
}

export async function takeFreeSeats(bookingId: number): Promise<FormState> {
  try {
    await callAsUser("/payments", {
      method: "POST",
      body: { bookingId, paymentMethod: "cash" },
    });
  } catch (error) {
    if (!isApiError(error, "BOOKING_NOT_PAYABLE", "BOOKING_EXPIRED")) {
      return failedForm(error);
    }
  }
  updateTag(eventsTag);
  redirect(`/bookings/${bookingId}/result`);
}

export async function cancelBooking(bookingId: number): Promise<FormState> {
  try {
    await callAsUser(`/bookings/${Number(bookingId)}/cancel`, {
      method: "PATCH",
    });
  } catch (error) {
    return failedForm(error);
  }
  updateTag(eventsTag);
  refresh();
  return { saved: "The booking is cancelled." };
}
