"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { callApi, isApiError } from "@/lib/api/client";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser, visitorIp } from "@/lib/session";
import { checkForm } from "@/lib/validation";
import {
  rememberEmail,
  waitingOrganizer,
  waitingOrganizerCookie,
} from "@/lib/waiting-email";

async function callAsVisitor(path: string, body: Record<string, string>) {
  await callApi(path, { method: "POST", body, visitorIp: await visitorIp() });
}

export async function askToBeOrganizer(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    organizationName: "name",
    email: "email",
    phoneNumber: "phone",
    description: "aboutEvents",
  });
  if (!isValid) return { fields, values };

  try {
    await callAsVisitor("/organizer-requests", values);
  } catch (error) {
    if (isApiError(error, "EMAIL_TAKEN")) {
      return {
        values,
        fields: {
          email:
            "This email already has an account. Use the one of your organization.",
        },
      };
    }
    return failedForm(error, values);
  }
  await rememberEmail(waitingOrganizerCookie, values.email);
  return { values, saved: values.email };
}

export async function confirmRequest(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, { code: "code" });
  if (!isValid) return { fields };

  const email = await waitingOrganizer();
  if (!email) redirect("/sell");

  try {
    await callAsVisitor("/organizer-requests/confirm", {
      email,
      code: values.code,
    });
  } catch (error) {
    if (isApiError(error, "WRONG_EMAIL_CODE")) {
      return { fields: { code: "The code is wrong or too old." } };
    }
    return failedForm(error);
  }
  (await cookies()).delete(waitingOrganizerCookie);
  return { saved: email };
}

export async function resendRequestCode(): Promise<FormState> {
  const email = await waitingOrganizer();
  if (!email) redirect("/sell");

  try {
    await callAsVisitor("/organizer-requests/resend-code", { email });
    return { saved: "A new code is on its way." };
  } catch (error) {
    return failedForm(error);
  }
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
    "Approved. The organizer gets a mail to choose a password.",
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
    "Rejected. A mail with your reason is on its way.",
    values,
  );
}
