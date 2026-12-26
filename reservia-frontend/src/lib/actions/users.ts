"use server";

import { refresh } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";
import { withoutSecrets } from "@/lib/without-secrets";

function failedUser(error: unknown, values: Record<string, string>): FormState {
  return isApiError(error, "EMAIL_TAKEN")
    ? {
        values: withoutSecrets(values),
        fields: { email: "This email already has an account." },
      }
    : failedForm(error, values);
}

export async function addOrganizer(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    name: "name",
    email: "email",
    phoneNumber: "optionalPhone",
    password: "newPassword",
  });
  if (!isValid) return { fields, values: withoutSecrets(values) };

  try {
    await callAsUser("/users", {
      method: "POST",
      body: {
        ...values,
        phoneNumber: values.phoneNumber || undefined,
        role: "organizer",
      },
    });
  } catch (error) {
    return failedUser(error, values);
  }
  refresh();
  return { saved: `${values.name} can log in now.` };
}

export async function saveUser(
  userId: number,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    name: "name",
    email: "email",
    phoneNumber: "optionalPhone",
    ...(form.has("role") && { role: "role" }),
  });
  if (!isValid) return { fields, values };

  try {
    await callAsUser(`/users/${Number(userId)}`, {
      method: "PATCH",
      body: { ...values, phoneNumber: values.phoneNumber || null },
    });
  } catch (error) {
    return failedUser(error, values);
  }
  refresh();
  return { saved: `${values.name} is saved.` };
}

export async function switchUser(
  userId: number,
  isActive: boolean,
): Promise<FormState> {
  try {
    await callAsUser(`/users/${Number(userId)}`, {
      method: "PATCH",
      body: { isActive: Boolean(isActive) },
    });
  } catch (error) {
    return failedForm(error);
  }
  refresh();
  return { saved: isActive ? "The account is on." : "The account is off." };
}
