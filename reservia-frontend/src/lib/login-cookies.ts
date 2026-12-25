import "server-only";
import type { ApiAnswer } from "./api/client";
import type { Role } from "./api/types";

export const accessCookie = "reservia_access";
export const renewCookie = "reservia_renew";

const apiCookie = "reservia_refresh";
const spareSeconds = 30;

export type Session = { token: string; userId: number; role: Role };

type CookieToSet = { name: string; value: string; maxAge: number };

function readPayload(token: string) {
  try {
    const [, payload] = token.split(".");
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function secondsLeft(token: string) {
  const payload = readPayload(token);
  return payload?.exp ? payload.exp - Math.floor(Date.now() / 1000) : 0;
}

export function readSession(token: string | undefined): Session | null {
  if (!token || secondsLeft(token) <= spareSeconds) return null;
  const payload = readPayload(token);
  return { token, userId: payload.id, role: payload.role };
}

export function loginCookies(
  answer: ApiAnswer<{ accessToken: string }>,
): CookieToSet[] {
  const access = answer.data.accessToken;
  const cookies = [
    { name: accessCookie, value: access, maxAge: secondsLeft(access) },
  ];

  const renew = answer.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${apiCookie}=`));
  if (renew) {
    cookies.push({
      name: renewCookie,
      value: decodeURIComponent(renew.split(";")[0].slice(apiCookie.length + 1)),
      maxAge: Number(/max-age=(\d+)/i.exec(renew)?.[1] ?? 0),
    });
  }
  return cookies;
}

export function apiCookieHeader(renewToken: string) {
  return `${apiCookie}=${encodeURIComponent(renewToken)}`;
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
