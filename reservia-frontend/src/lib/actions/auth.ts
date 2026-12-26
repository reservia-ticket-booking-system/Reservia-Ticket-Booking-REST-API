"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isInnerPath, pageAfterLogin } from "@/lib/access";
import { callApi, isApiError } from "@/lib/api/client";
import { failedForm, type FormState } from "@/lib/form-state";
import {
  apiCookieHeader,
  cookieOptions,
  readSession,
  renewCookie,
} from "@/lib/login-cookies";
import {
  callAsUser,
  clearLogin,
  getSession,
  saveLogin,
  visitorIp,
} from "@/lib/session";
import { waitingEmail, waitingEmailCookie } from "@/lib/waiting-email";
import { checkForm } from "@/lib/validation";
import { withoutSecrets } from "@/lib/without-secrets";

type Token = { accessToken: string };

const waitingEmailSeconds = 1800;

async function rememberEmail(email: string) {
  (await cookies()).set(
    waitingEmailCookie,
    email,
    cookieOptions(waitingEmailSeconds),
  );
}

async function nextPage(form: FormData) {
  const next = form.get("next");
  if (next !== null) return next;
  const address = (await headers()).get("referer") ?? "";
  return URL.parse(address)?.searchParams.get("next");
}

async function verifyPage(form: FormData) {
  const next = await nextPage(form);
  return isInnerPath(next)
    ? `/verify?next=${encodeURIComponent(next)}`
    : "/verify";
}

async function startSession(path: string, body: unknown, next: unknown) {
  const answer = await callApi<Token>(path, {
    method: "POST",
    body,
    visitorIp: await visitorIp(),
  });
  await saveLogin(answer);
  const session = readSession(answer.data.accessToken);
  return session ? pageAfterLogin(session.role, next) : "/";
}

export async function login(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    email: "email",
    password: "password",
  });
  if (!isValid) return { fields, values: withoutSecrets(values) };

  let page: string;
  try {
    page = await startSession("/auth/login", values, await nextPage(form));
  } catch (error) {
    if (!isApiError(error, "EMAIL_NOT_VERIFIED")) {
      return failedForm(error, values);
    }
    await rememberEmail(values.email);
    await resendCode();
    page = await verifyPage(form);
  }
  redirect(page);
}

export async function loginWithGoogle(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  let page: string;
  try {
    page = await startSession(
      "/auth/google",
      { idToken: form.get("idToken") },
      form.get("next"),
    );
  } catch (error) {
    return failedForm(error);
  }
  redirect(page);
}

export async function register(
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
    await callApi("/auth/register", {
      method: "POST",
      body: { ...values, phoneNumber: values.phoneNumber || undefined },
      visitorIp: await visitorIp(),
    });
  } catch (error) {
    if (isApiError(error, "EMAIL_TAKEN")) {
      return {
        values: withoutSecrets(values),
        fields: { email: "This email already has an account. Log in instead." },
      };
    }
    return failedForm(error, values);
  }
  await rememberEmail(values.email);
  redirect(await verifyPage(form));
}

export async function verifyEmail(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, { code: "code" });
  if (!isValid) return { fields };

  const email = await waitingEmail();
  if (!email) redirect("/login");

  let page: string;
  try {
    page = await startSession(
      "/auth/verify-email",
      { email, code: values.code },
      await nextPage(form),
    );
  } catch (error) {
    if (isApiError(error, "WRONG_EMAIL_CODE")) {
      return { fields: { code: "The code is wrong or too old." } };
    }
    return failedForm(error);
  }
  (await cookies()).delete(waitingEmailCookie);
  redirect(page);
}

export async function resendCode(): Promise<FormState> {
  const email = await waitingEmail();
  if (!email) redirect("/login");

  try {
    await callApi("/auth/resend-code", {
      method: "POST",
      body: { email },
      visitorIp: await visitorIp(),
    });
    return { saved: "A new code is on its way." };
  } catch (error) {
    return failedForm(error);
  }
}

export async function forgotPassword(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, { email: "email" });
  if (!isValid) return { fields, values };

  try {
    await callApi("/auth/forgot-password", {
      method: "POST",
      body: values,
      visitorIp: await visitorIp(),
    });
    return { values, saved: "If this email is registered, a link has been sent." };
  } catch (error) {
    return failedForm(error, values);
  }
}

export async function resetPassword(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields } = checkForm(form, { newPassword: "newPassword" });
  if (!fields.newPassword && form.get("repeatPassword") !== values.newPassword) {
    fields.repeatPassword = "The two passwords are not the same.";
  }
  if (Object.keys(fields).length > 0) return { fields };

  try {
    await callApi("/auth/reset-password", {
      method: "POST",
      body: { token: form.get("token"), newPassword: values.newPassword },
      visitorIp: await visitorIp(),
    });
  } catch (error) {
    return failedForm(error);
  }
  await clearLogin();
  redirect("/login?reason=password");
}

export async function logout() {
  const renewToken = (await cookies()).get(renewCookie)?.value;
  const session = await getSession();

  await callApi("/auth/logout", {
    method: "POST",
    token: session?.token,
    cookie: renewToken ? apiCookieHeader(renewToken) : undefined,
    visitorIp: await visitorIp(),
  }).catch(() => null);
  await clearLogin();
  redirect("/");
}

export async function logoutEverywhere() {
  await callAsUser("/auth/logout-all", { method: "POST" });
  await clearLogin();
  redirect("/login?reason=everywhere");
}

export async function saveProfile(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    name: "name",
    phoneNumber: "optionalPhone",
  });
  if (!isValid) return { fields, values };

  try {
    await callAsUser("/auth/me", {
      method: "PATCH",
      body: { name: values.name, phoneNumber: values.phoneNumber || null },
    });
  } catch (error) {
    if (isApiError(error, "NOTHING_TO_CHANGE")) return { values, saved: "Saved" };
    return failedForm(error, values);
  }
  refresh();
  return { values, saved: "Saved" };
}

export async function changePassword(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields } = checkForm(form, {
    currentPassword: "password",
    newPassword: "newPassword",
  });
  if (Object.keys(fields).length > 0) return { fields };

  try {
    await callAsUser("/auth/change-password", { method: "PATCH", body: values });
  } catch (error) {
    if (isApiError(error, "WRONG_PASSWORD")) {
      return { fields: { currentPassword: "This password is wrong." } };
    }
    if (isApiError(error, "SAME_PASSWORD")) {
      return { fields: { newPassword: "Choose a password you do not use now." } };
    }
    return failedForm(error);
  }
  await clearLogin();
  redirect("/login?reason=password");
}
