"use client";

import { CircleCheck, House, Map, MapPin } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { saveLocation } from "@/lib/actions/locations";
import type { Location } from "@/lib/api/types";

type LocationFormProps = {
  location: Location | null;
  cities: string[];
  onClose: () => void;
};

export function LocationForm({ location, cities, onClose }: LocationFormProps) {
  const { state, formAction, formRef, isPending } = useFormAction(
    saveLocation.bind(null, location?.id ?? null),
  );
  const { values, fields } = state;
  const isActive = values ? values.isActive === "true" : location?.isActive;

  return (
    <Card>
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <h2 className="text-card font-semibold break-words">
          {location ? `Change ${location.name}` : "New location"}
        </h2>
        <TextField
          label="Name"
          name="name"
          icon={MapPin}
          required
          autoFocus={location !== null}
          maxLength={150}
          autoComplete="off"
          defaultValue={values?.name ?? location?.name}
          error={fields?.name}
        />
        <TextField
          label="City"
          name="city"
          icon={Map}
          required
          list="known-cities"
          maxLength={100}
          autoComplete="off"
          defaultValue={values?.city ?? location?.city}
          error={fields?.city}
        />
        <datalist id="known-cities">
          {cities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        <TextField
          label="Address"
          name="address"
          icon={House}
          required
          maxLength={250}
          autoComplete="off"
          defaultValue={values?.address ?? location?.address}
          error={fields?.address}
        />
        <Switch
          key={String(isActive)}
          label="Can be used for events"
          name="isActive"
          defaultChecked={isActive ?? true}
        />
        <FormError error={state.error} />
        {state.saved && <Notice tone="success" title={state.saved} />}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={isPending} className="flex-1">
            <CircleCheck size={20} aria-hidden />
            Save
          </Button>
          {location && (
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
