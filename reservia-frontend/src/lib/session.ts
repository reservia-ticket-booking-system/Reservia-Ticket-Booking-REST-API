import "server-only";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  callApi,
  isApiError,
  type ApiAnswer,
  type ApiOptions,
} from "./api/client";
import type { Role, User } from "./api/types";
import {
  accessCookie,
  cookieOptions,
  loginCookies,
  readSession,
  renewCookie,
} from "./login-cookies";

export async function getSession() {
  const token = (await cookies()).get(accessCookie)?.value;
  await io();
  return readSession(token);
}

export async function visitorIp() {
  return (await headers()).get("x-forwarded-for");
}

export async function callAsUser<T>(
  path: string,
  options: Omit<ApiOptions, "token" | "visitorIp"> = {},
) {
  const session = await getSession();
  if (!session) redirect("/login?reason=ended");

  try {
    return await callApi<T>(path, {
      ...options,
      token: session.token,
      visitorIp: await visitorIp(),
    });
  } catch (error) {
    if (isApiError(error, "SESSION_ENDED", "ACCOUNT_DISABLED", "UNAUTHORIZED")) {
      redirect("/login?reason=ended");
    }
    throw error;
  }
}

export const requireUser = cache(
  async () => (await callAsUser<User>("/auth/me")).data,
);

export async function getCurrentUser() {
  if (!(await getSession())) return null;

  try {
    return await requireUser();
  } catch {
    return null;
  }
}

export async function requireRole(role: Role) {
  const session = await getSession();
  if (!session) redirect("/login?reason=ended");
  if (session.role !== role) redirect("/no-access");
}

export async function saveLogin(answer: ApiAnswer<{ accessToken: string }>) {
  const store = await cookies();
  for (const { name, value, maxAge } of loginCookies(answer)) {
    store.set(name, value, cookieOptions(maxAge));
  }
}

export async function clearLogin() {
  const store = await cookies();
  store.delete(accessCookie);
  store.delete(renewCookie);
}
