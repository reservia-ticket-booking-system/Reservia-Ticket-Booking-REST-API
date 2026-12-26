import "server-only";
import type { PageMeta } from "./types";

export const apiUrl = process.env.API_URL ?? "http://localhost:3000";

type FieldError = { field: string; messages: string[] };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldError[];
  readonly retryAfter: number | null;

  constructor(
    status: number,
    code: string,
    fields: FieldError[] = [],
    retryAfter: number | null = null,
  ) {
    super(`The API answered ${status} ${code}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.retryAfter = retryAfter;
  }
}

export type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  cookie?: string;
  visitorIp?: string | null;
  longestWait?: number;
};

const uploadWait = 60_000;
const usualWait = 10_000;

export type ApiAnswer<T> = { data: T; meta: PageMeta; headers: Headers };

export async function callApi<T>(
  path: string,
  {
    method = "GET",
    body,
    token,
    cookie,
    visitorIp,
    longestWait = body instanceof FormData ? uploadWait : usualWait,
  }: ApiOptions = {},
): Promise<ApiAnswer<T>> {
  const headers = new Headers();
  const isUpload = body instanceof FormData;
  if (body !== undefined && !isUpload) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (cookie) headers.set("Cookie", cookie);
  if (visitorIp) headers.set("X-Forwarded-For", visitorIp);

  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers,
    body: isUpload || body === undefined ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(longestWait),
  }).catch(() => {
    throw new ApiError(503, "SERVICE_UNAVAILABLE");
  });

  const answer = await response.json().catch(() => null);

  if (!response.ok || !answer?.success) {
    throw new ApiError(
      response.status,
      answer?.code ?? "INTERNAL_SERVER_ERROR",
      answer?.fields ?? [],
      Number(response.headers.get("Retry-After")) || null,
    );
  }

  return { data: answer.data, meta: answer.meta, headers: response.headers };
}

export function isApiError(error: unknown, ...codes: string[]) {
  return (
    error instanceof ApiError &&
    (codes.length === 0 || codes.includes(error.code))
  );
}
