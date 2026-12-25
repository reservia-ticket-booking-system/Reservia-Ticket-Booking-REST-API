import type { TicketKey } from "./api/types";

const letters = new TextEncoder();
const markBytes = 16;

function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function stepAt(milliseconds: number, stepSeconds: number) {
  return Math.floor(milliseconds / 1000 / stepSeconds);
}

export async function makeTicketCode(
  { ticketNumber, key }: TicketKey,
  step: number,
) {
  const secret = await crypto.subtle.importKey(
    "raw",
    letters.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    secret,
    letters.encode(`${ticketNumber}.${step}`),
  );
  const mark = toBase64Url(new Uint8Array(signed).subarray(0, markBytes));
  return `RSV1.${ticketNumber}.${step}.${mark}`;
}
