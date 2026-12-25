"use server";

import { isIP } from "node:net";
import { refresh } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser, visitorIp } from "@/lib/session";
import { checkForm } from "@/lib/validation";

function tidyIp(typed: string) {
  const ip = typed.replace(/^::ffff:(?=[\d.]+$)/i, "");
  return isIP(ip) === 6 && URL.canParse(`http://[${ip}]`)
    ? new URL(`http://[${ip}]`).hostname.slice(1, -1)
    : ip;
}

async function problemWithIp(ip: string) {
  if (!isIP(ip) || ip.includes("%")) return "This is not an IP address.";

  const own = (await visitorIp())?.split(",")[0].trim();
  const isThisServer = /^127\.|^::1$/.test(ip);
  return ip === own || isThisServer
    ? "This is your own address. You would lock yourself out."
    : null;
}

export async function blockIp(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields } = checkForm(form, {
    minutes: "blockMinutes",
    reason: "reason",
  });
  const ip = tidyIp(String(form.get("ip") ?? "").trim());
  const shown = { ...values, ip };
  const ipProblem = await problemWithIp(ip);
  if (ipProblem) fields.ip = ipProblem;
  if (Object.keys(fields).length > 0) return { values: shown, fields };

  const { minutes, reason } = values;
  try {
    await callAsUser("/security/ip-blocks", {
      method: "POST",
      body: {
        ip,
        minutes: minutes ? Number(minutes) : undefined,
        reason: reason || undefined,
      },
    });
  } catch (error) {
    return failedForm(error, shown);
  }
  refresh();
  return {
    saved: minutes
      ? `${ip} is blocked for ${Number(minutes)} minutes.`
      : `${ip} is blocked until you unblock it.`,
  };
}

export async function unblockIp(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const ip = String(form.get("ip") ?? "");
  try {
    await callAsUser(`/security/ip-blocks/${encodeURIComponent(ip)}`, {
      method: "DELETE",
    });
  } catch (error) {
    if (!isApiError(error, "NOT_FOUND")) return failedForm(error);
  }
  refresh();
  return { saved: `${ip} is free again.` };
}
