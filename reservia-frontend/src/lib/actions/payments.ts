"use server";

import { refresh } from "next/cache";
import { isApiError } from "@/lib/api/client";
import type { SmsMatches } from "@/lib/api/types";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

export type MatchState = FormState & { matches?: SmsMatches };

async function changePayment(
  path: string,
  saved: string,
  values?: Record<string, string>,
  body?: object,
): Promise<FormState> {
  try {
    await callAsUser(`/payments/${path}`, { method: "PATCH", body });
  } catch (error) {
    if (!isApiError(error, "PAYMENT_ALREADY_CHECKED")) {
      return failedForm(error, values);
    }
    refresh();
    return { saved: "Somebody has already checked this payment." };
  }
  refresh();
  return { saved };
}

export async function confirmPayment(paymentId: number) {
  return changePayment(
    `${Number(paymentId)}/confirm`,
    "Payment confirmed. The customer has the tickets.",
  );
}

export async function markSentBack(paymentId: number) {
  return changePayment(
    `${Number(paymentId)}/refunded`,
    "Marked as sent back.",
  );
}

export async function rejectPayment(
  paymentId: number,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    reason: "neededReason",
  });
  const moneyReceived = form.get("moneyReceived") === "true";
  const shown = { ...values, moneyReceived: String(moneyReceived) };
  if (!isValid) return { values: shown, fields };

  return changePayment(
    `${Number(paymentId)}/reject`,
    moneyReceived
      ? "Payment rejected. It waits under “Refund due” now."
      : "Payment rejected. The customer can send the right ID.",
    shown,
    { reason: values.reason, moneyReceived },
  );
}

export async function matchMessages(
  _state: MatchState,
  form: FormData,
): Promise<MatchState> {
  const messages = String(form.get("messages") ?? "")
    .replace(/\r\n/g, "\n")
    .trim();
  if (messages.length < 10) {
    return {
      values: { messages },
      fields: { messages: "Paste at least one message." },
    };
  }

  try {
    const { data } = await callAsUser<SmsMatches>("/payments/bkash/match", {
      method: "POST",
      body: { messages },
    });
    refresh();
    return { matches: data };
  } catch (error) {
    return failedForm(error, { messages });
  }
}
