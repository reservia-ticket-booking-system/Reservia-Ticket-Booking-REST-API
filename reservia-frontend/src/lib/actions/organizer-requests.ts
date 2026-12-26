"use server";

import { refresh } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

export async function askToBeOrganizer(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    organizationName: "name",
    phoneNumber: "phone",
    eventType: "eventType",
    description: "aboutEvents",
  });
  if (!isValid) return { fields, values };

  try {
    await callAsUser("/organizer-requests", { method: "POST", body: values });
  } catch (error) {
    if (!isApiError(error, "ORGANIZER_REQUEST_OPEN")) {
      return failedForm(error, values);
    }
  }
  refresh();
  return {};
}

async function answerRequest(
  path: string,
  saved: string,
  values?: Record<string, string>,
): Promise<FormState> {
  try {
    await callAsUser(`/organizer-requests/${path}`, {
      method: "PATCH",
      body: values,
    });
  } catch (error) {
    if (!isApiError(error, "ORGANIZER_REQUEST_ANSWERED")) {
      return failedForm(error, values);
    }
    refresh();
    return { saved: "Somebody has already answered this request." };
  }
  refresh();
  return { saved };
}

export async function approveOrganizer(requestId: number) {
  return answerRequest(
    `${Number(requestId)}/approve`,
    "Approved. The new organizer gets a mail.",
  );
}

export async function rejectOrganizer(
  requestId: number,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    reason: "eventReason",
  });
  if (!isValid) return { fields, values };

  return answerRequest(
    `${Number(requestId)}/reject`,
    "Rejected. The customer gets a mail with your reason.",
    values,
  );
}
