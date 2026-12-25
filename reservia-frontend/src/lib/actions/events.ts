"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isApiError } from "@/lib/api/client";
import { messageFor } from "@/lib/api/messages";
import type { EventDetails } from "@/lib/api/types";
import { eventsTag } from "@/lib/events";
import { failedForm, type FormState } from "@/lib/form-state";
import { fromInputTime, toInputTime } from "@/lib/format";
import { getEditableEvent } from "@/lib/own-events";
import { rules } from "@/lib/rules";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

const fieldChecks = {
  type: "eventType",
  name: "title",
  description: "description",
  locationId: "location",
  startsAt: "moment",
  endsAt: "moment",
  capacity: "seats",
  seatsPerRow: "seatsInRow",
  pricePerTicket: "price",
};

const numbers = ["locationId", "capacity", "seatsPerRow", "pricePerTicket"];

const fieldProblems: Record<string, Record<string, string>> = {
  START_IN_PAST: { startsAt: "The start must be in the future." },
  END_BEFORE_START: { endsAt: "The end must be after the start." },
  TOO_MANY_ROWS: { seatsPerRow: "Put more seats in a row." },
  LOCATION_NOT_ACTIVE: { locationId: "This location is switched off." },
};

function toBody(values: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => {
      if (numbers.includes(name)) return [name, Number(value)];
      if (name.endsWith("sAt")) return [name, fromInputTime(value)];
      return [name, name === "description" && !value ? null : value];
    }),
  );
}

function onlyChanged(values: Record<string, string>, event: EventDetails) {
  const old: Record<string, string> = {
    type: event.type,
    name: event.name,
    description: event.description ?? "",
    locationId: String(event.location.id),
    startsAt: toInputTime(event.startsAt),
    endsAt: toInputTime(event.endsAt),
    pricePerTicket: String(event.pricePerTicket),
  };
  return Object.fromEntries(
    Object.entries(values).filter(
      ([name, value]) => name in old && old[name] !== value,
    ),
  );
}

function failedEvent(error: unknown, values: Record<string, string>) {
  const fields = Object.entries(fieldProblems).find(([code]) =>
    isApiError(error, code),
  )?.[1];
  if (fields) return { values, fields };

  if (isApiError(error, "RESOURCE_HAS_BOOKINGS")) {
    return {
      values,
      error: {
        code: "RESOURCE_HAS_BOOKINGS",
        title: "Somebody booked this event just now",
        text: "Date, place and price are locked. Load the page again.",
      },
    };
  }
  return failedForm(error, values);
}

async function sendPoster(eventId: number, form: FormData) {
  const poster = form.get("poster");
  if (!(poster instanceof File) || poster.size === 0) return null;
  if (poster.size > rules.posterMegabytes * 1024 * 1024) {
    return `Use a picture up to ${rules.posterMegabytes} MB.`;
  }

  const body = new FormData();
  body.set("poster", poster);
  try {
    await callAsUser(`/resources/${eventId}/poster`, { method: "PUT", body });
    return null;
  } catch (error) {
    if (isApiError(error, "POSTER_NOT_READABLE", "PAYLOAD_TOO_LARGE")) {
      return "Use a JPG, PNG or WebP picture up to 5 MB.";
    }
    return failedForm(error).error?.title ?? "The poster was not saved.";
  }
}

export async function createEvent(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, fieldChecks);
  if (!isValid) return { values, fields };
  if (values.endsAt <= values.startsAt) {
    return { values, fields: fieldProblems.END_BEFORE_START };
  }

  let eventId: number;
  try {
    const { data } = await callAsUser<EventDetails>("/resources", {
      method: "POST",
      body: {
        ...toBody(values),
        isAvailable: form.get("isAvailable") === "true",
      },
    });
    eventId = data.id;
  } catch (error) {
    return failedEvent(error, values);
  }

  const posterProblem = await sendPoster(eventId, form);
  updateTag(eventsTag);
  redirect(
    posterProblem
      ? `/organizer/events/${eventId}?poster=failed`
      : `/organizer/events/${eventId}/seats?new=1`,
  );
}

export async function changeEvent(
  eventId: number,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const event = await getEditableEvent(eventId);
  if (!event) {
    return { error: { code: "NOT_FOUND", ...messageFor("NOT_FOUND") } };
  }

  const inForm = Object.entries(fieldChecks).filter(([name]) => form.has(name));
  const { values, fields, isValid } = checkForm(form, Object.fromEntries(inForm));
  if (!isValid) return { values, fields };
  if (values.startsAt && values.endsAt <= values.startsAt) {
    return { values, fields: fieldProblems.END_BEFORE_START };
  }

  const changed = toBody(onlyChanged(values, event));
  try {
    if (Object.keys(changed).length > 0) {
      await callAsUser(`/resources/${event.id}`, {
        method: "PATCH",
        body: changed,
      });
    }
  } catch (error) {
    return failedEvent(error, values);
  }

  const posterProblem = await sendPoster(event.id, form);
  updateTag(eventsTag);
  refresh();
  return posterProblem
    ? { values, fields: { poster: posterProblem } }
    : { saved: "Saved." };
}

export async function setOnSale(
  eventId: number,
  isAvailable: boolean,
): Promise<FormState> {
  try {
    await callAsUser(`/resources/${Number(eventId)}`, {
      method: "PATCH",
      body: { isAvailable: isAvailable === true },
    });
  } catch (error) {
    return failedForm(error);
  }
  updateTag(eventsTag);
  refresh();
  return {};
}

export async function removePoster(eventId: number): Promise<FormState> {
  try {
    await callAsUser(`/resources/${Number(eventId)}/poster`, {
      method: "DELETE",
    });
  } catch (error) {
    if (!isApiError(error, "NOT_FOUND")) return failedForm(error);
  }
  updateTag(eventsTag);
  refresh();
  return {};
}

export async function deleteEvent(eventId: number): Promise<FormState> {
  try {
    await callAsUser(`/resources/${Number(eventId)}`, { method: "DELETE" });
  } catch (error) {
    if (!isApiError(error, "NOT_FOUND")) return failedForm(error);
  }
  updateTag(eventsTag);
  refresh();
  return {};
}
