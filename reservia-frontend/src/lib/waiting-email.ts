import "server-only";
import { cookies } from "next/headers";
import { cookieOptions } from "./login-cookies";

export const waitingEmailCookie = "reservia_waiting_email";
export const waitingOrganizerCookie = "reservia_waiting_organizer";

const waitingSeconds = 1800;

export async function waitingEmail() {
  return (await cookies()).get(waitingEmailCookie)?.value;
}

export async function waitingOrganizer() {
  return (await cookies()).get(waitingOrganizerCookie)?.value;
}

export async function rememberEmail(cookie: string, email: string) {
  (await cookies()).set(cookie, email, cookieOptions(waitingSeconds));
}
