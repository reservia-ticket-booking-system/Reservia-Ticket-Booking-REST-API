import "server-only";
import { cookies } from "next/headers";

export const waitingEmailCookie = "reservia_waiting_email";

export async function waitingEmail() {
  return (await cookies()).get(waitingEmailCookie)?.value;
}
