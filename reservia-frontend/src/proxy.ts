import { NextResponse, type NextRequest } from "next/server";
import { homeOf, isOpenToGuests, neededRole } from "@/lib/access";
import { ApiError, callApi } from "@/lib/api/client";
import {
  accessCookie,
  apiCookieHeader,
  cookieOptions,
  loginCookies,
  readSession,
  renewCookie,
} from "@/lib/login-cookies";

type Renewed = ReturnType<typeof loginCookies> | "ended" | "later";

const running = new Map<string, Promise<Renewed>>();

async function askForNewLogin(token: string, visitorIp: string | null) {
  try {
    return loginCookies(
      await callApi<{ accessToken: string }>("/auth/refresh", {
        method: "POST",
        cookie: apiCookieHeader(token),
        visitorIp,
      }),
    );
  } catch (error) {
    return error instanceof ApiError && error.status === 401
      ? "ended"
      : "later";
  }
}

function renewLogin(token: string, visitorIp: string | null) {
  const started = running.get(token);
  if (started) return started;

  const renewal = askForNewLogin(token, visitorIp).finally(() =>
    running.delete(token),
  );
  running.set(token, renewal);
  return renewal;
}

function guard(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needed = neededRole(pathname);
  if (!needed || !["GET", "HEAD"].includes(request.method)) return null;

  const session = readSession(request.cookies.get(accessCookie)?.value);
  if (!session) {
    if (isOpenToGuests(pathname)) return null;
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  if (needed !== "any" && needed !== session.role) {
    const isStart = Object.values(homeOf).includes(pathname);
    return NextResponse.redirect(
      new URL(isStart ? homeOf[session.role] : "/no-access", request.url),
    );
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const renewToken = request.cookies.get(renewCookie)?.value;
  const isFresh = readSession(request.cookies.get(accessCookie)?.value);

  if (isFresh || !renewToken) return guard(request) ?? NextResponse.next();

  const renewed = await renewLogin(
    renewToken,
    request.headers.get("x-forwarded-for"),
  );

  if (renewed === "later") return guard(request) ?? NextResponse.next();

  if (renewed === "ended") {
    request.cookies.delete(accessCookie);
    request.cookies.delete(renewCookie);
    const response =
      guard(request) ?? NextResponse.next({ request: { headers: request.headers } });
    response.cookies.delete(accessCookie);
    response.cookies.delete(renewCookie);
    return response;
  }

  for (const { name, value } of renewed) request.cookies.set(name, value);
  const response =
    guard(request) ?? NextResponse.next({ request: { headers: request.headers } });
  for (const { name, value, maxAge } of renewed) {
    response.cookies.set(name, value, cookieOptions(maxAge));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|api/|uploads/|.*\\.[a-z0-9]+$).*)", "/api/chat"],
};
