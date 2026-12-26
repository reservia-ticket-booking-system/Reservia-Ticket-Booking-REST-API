"use server";

import { refresh, updateTag } from "next/cache";
import { isApiError } from "@/lib/api/client";
import { eventsTag, placesTag } from "@/lib/events";
import { failedForm, type FormState } from "@/lib/form-state";
import { callAsUser } from "@/lib/session";
import { checkForm } from "@/lib/validation";

function showNewPlaces() {
  updateTag(placesTag);
  updateTag(eventsTag);
  refresh();
}

export async function saveLocation(
  locationId: number | null,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const { values, fields, isValid } = checkForm(form, {
    name: "title",
    city: "city",
    address: "address",
  });
  const isActive = form.get("isActive") === "on";
  const shown = { ...values, isActive: String(isActive) };
  if (!isValid) return { values: shown, fields };

  try {
    await callAsUser(
      locationId ? `/locations/${Number(locationId)}` : "/locations",
      {
        method: locationId ? "PATCH" : "POST",
        body: { ...values, isActive },
      },
    );
  } catch (error) {
    return failedForm(error, shown);
  }
  showNewPlaces();
  return { saved: `${values.name} is saved.` };
}

export async function deleteLocation(locationId: number): Promise<FormState> {
  try {
    await callAsUser(`/locations/${Number(locationId)}`, { method: "DELETE" });
  } catch (error) {
    if (!isApiError(error, "NOT_FOUND")) return failedForm(error);
  }
  showNewPlaces();
  return {};
}
