"use server";

import { refresh, updateTag } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { eventsTag } from "@/lib/events";
import { failedForm, type FormState } from "@/lib/form-state";
import { fromInputTime } from "@/lib/format";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

async function change(
  path: string,
  method: "PATCH" | "DELETE",
  body?: Record<string, string>,
): Promise<FormState> {
  try {
    await callAsUser(`/resources/${path}`, { method, body });
  } catch (error) {
    return failedForm(error, body);
  }
  updateTag(eventsTag);
  refresh();
  return { saved: "Saved." };
}

async function changeWithReason(
  path: string,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    reason: "eventReason",
  });
  return isValid ? change(path, "PATCH", values) : { values, fields };
}

export async function cancelEvent(eventId: number, form: FormData) {
  return changeWithReason(`${Number(eventId)}/cancel`, form);
}

export async function askToCancel(eventId: number, form: FormData) {
  return changeWithReason(`${Number(eventId)}/cancel-request`, form);
}

export async function rejectCancelRequest(eventId: number, form: FormData) {
  return changeWithReason(`${Number(eventId)}/cancel-request/reject`, form);
}

export async function takeRequestBack(eventId: number) {
  return change(`${Number(eventId)}/cancel-request`, "DELETE");
}

export async function postponeEvent(
  eventId: number,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    startsAt: "moment",
    endsAt: "moment",
    reason: "eventReason",
  });
  if (!isValid) return { values, fields };

  try {
    await callAsUser(`/resources/${Number(eventId)}/postpone`, {
      method: "PATCH",
      body: {
        startsAt: fromInputTime(values.startsAt),
        endsAt: fromInputTime(values.endsAt),
        reason: values.reason,
      },
    });
  } catch (error) {
    if (isApiError(error, "START_NOT_LATER")) {
      return {
        values,
        fields: { startsAt: "The new start must be later than the old one." },
      };
    }
    if (isApiError(error, "START_IN_PAST")) {
      return {
        values,
        fields: { startsAt: "The start must be in the future." },
      };
    }
    if (isApiError(error, "END_BEFORE_START")) {
      return { values, fields: { endsAt: "The end must be after the start." } };
    }
    return failedForm(error, values);
  }
  updateTag(eventsTag);
  refresh();
  return { saved: "Saved." };
}
