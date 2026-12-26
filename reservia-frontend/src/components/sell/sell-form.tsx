"use client";

import { Building2, Send, Smartphone } from "lucide-react";
import { eventTypes } from "@/components/events/event-types";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { askToBeOrganizer } from "@/lib/actions/organizer-requests";
import type { EventType, OrganizerRequest } from "@/lib/api/types";
import { rules } from "@/lib/rules";

type SellFormProps = {
  phoneNumber: string | null;
  last: OrganizerRequest | null;
};

export function SellForm({ phoneNumber, last }: SellFormProps) {
  const { state, formAction, formRef, isPending } =
    useFormAction(askToBeOrganizer);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <TextField
        label="Your organization"
        name="organizationName"
        icon={Building2}
        autoComplete="organization"
        required
        maxLength={100}
        defaultValue={state.values?.organizationName ?? last?.organizationName}
        error={state.fields?.organizationName}
      />
      <TextField
        label="Phone"
        name="phoneNumber"
        type="tel"
        icon={Smartphone}
        autoComplete="tel"
        placeholder="01XXXXXXXXX"
        required
        defaultValue={
          state.values?.phoneNumber ?? last?.phoneNumber ?? phoneNumber ?? ""
        }
        error={state.fields?.phoneNumber}
      />
      <SelectField
        key={state.values?.eventType}
        label="Kind of events"
        name="eventType"
        required
        defaultValue={state.values?.eventType ?? last?.eventType ?? "concert"}
        error={state.fields?.eventType}
      >
        {(Object.keys(eventTypes) as EventType[]).map((type) => (
          <option key={type} value={type}>
            {eventTypes[type].name}
          </option>
        ))}
      </SelectField>
      <TextArea
        label="About your events"
        name="description"
        required
        maxLength={rules.requestLetters}
        defaultValue={state.values?.description ?? last?.description}
        error={state.fields?.description}
      />
      <FormError error={state.error} />
      <Button type="submit" size="large" loading={isPending}>
        <Send size={20} aria-hidden />
        Send request
      </Button>
    </form>
  );
}
