"use client";

import {
  Armchair,
  Banknote,
  CalendarDays,
  CircleCheck,
  LayoutGrid,
  Lock,
  Pencil,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { eventTypes } from "@/components/events/event-types";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { SelectField } from "@/components/ui/select-field";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { changeEvent, createEvent, removePoster } from "@/lib/actions/events";
import type { EventDetails, EventType, Place } from "@/lib/api/types";
import type { Problem } from "@/lib/form-state";
import { toInputTime } from "@/lib/format";
import { rules } from "@/lib/rules";
import { HallPreview } from "./hall-preview";
import { PosterField } from "./poster-field";
import { TypePicker } from "./type-picker";

type EventFormProps = {
  event?: EventDetails;
  locations: Place[];
  isLocked?: boolean;
  startLocation?: string;
  hasOwnLocations?: boolean;
};

export function EventForm({
  event,
  locations,
  isLocked = false,
  startLocation = "",
  hasOwnLocations = true,
}: EventFormProps) {
  const [type, setType] = useState<EventType>(event?.type ?? "concert");
  const [hall, setHall] = useState({ capacity: "", seatsPerRow: "10" });
  const [poster, setPoster] = useState<File | null>(null);
  const [isRemoving, startRemoving] = useTransition();
  const [notRemoved, setNotRemoved] = useState<Problem>();

  const { state, formAction, formRef, isPending } = useFormAction(
    async (old, form) => {
      if (poster) form.set("poster", poster);
      const answer = await (event
        ? changeEvent(event.id, old, form)
        : createEvent(old, form));
      if (answer?.saved) setPoster(null);
      return answer;
    },
  );
  const { values, fields } = state;

  const send = event ? (
    <Button type="submit" loading={isPending}>
      <CircleCheck size={20} aria-hidden />
      Save
    </Button>
  ) : (
    <div className="flex flex-wrap gap-3">
      <Button
        type="submit"
        name="isAvailable"
        value="false"
        variant="secondary"
        loading={isPending}
      >
        <CircleCheck size={20} aria-hidden />
        Save, not on sale
      </Button>
      <Button
        type="submit"
        name="isAvailable"
        value="true"
        loading={isPending}
      >
        <Ticket size={20} aria-hidden />
        Open the sale
      </Button>
    </div>
  );

  const answer = (
    <>
      <FormError error={state.error ?? notRemoved} />
      {state.saved && <Notice tone="success" title={state.saved} />}
      {fields && (
        <Notice tone="danger" title="Not saved yet" urgent>
          Look at the red fields.
        </Notice>
      )}
    </>
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-6"
    >
      <PageTitle
        text={event && "Changes show on the website at once."}
        action={<div className="hidden xl:block">{send}</div>}
      >
        {event ? event.name : "New event"}
      </PageTitle>
      <div className="hidden flex-col gap-6 xl:not-empty:flex">
        {answer}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-5">
            <TypePicker value={type} onChange={setType} />
            <TextField
              label="Event name"
              name="name"
              icon={Pencil}
              required
              maxLength={150}
              autoComplete="off"
              defaultValue={values?.name ?? event?.name}
              error={fields?.name}
            />
            <TextArea
              label="Description"
              name="description"
              maxLength={rules.descriptionLetters}
              defaultValue={values?.description ?? event?.description ?? ""}
              error={fields?.description}
            />
          </Card>

          <Card className="flex flex-col gap-5">
            <h2 className="text-card font-semibold">Where and when</h2>
            <SelectField
              label="Location"
              name="locationId"
              required
              disabled={isLocked}
              defaultValue={
                values?.locationId ?? event?.location.id ?? startLocation
              }
              key={`location ${values?.locationId ?? event?.location.id}`}
              error={fields?.locationId}
            >
              <option value="">Pick a location</option>
              {locations.map(({ id, name, city }) => (
                <option key={id} value={id}>
                  {name}, {city}
                </option>
              ))}
            </SelectField>
            {hasOwnLocations && (
              <Link
                href="/organizer/locations"
                className="-mt-2 self-start text-label font-semibold text-brand-ink underline underline-offset-4"
              >
                Add or change locations
              </Link>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Starts"
                name="startsAt"
                type="datetime-local"
                icon={CalendarDays}
                required
                disabled={isLocked}
                defaultValue={
                  values?.startsAt ?? (event && toInputTime(event.startsAt))
                }
                error={fields?.startsAt}
              />
              <TextField
                label="Ends"
                name="endsAt"
                type="datetime-local"
                icon={CalendarDays}
                required
                disabled={isLocked}
                defaultValue={
                  values?.endsAt ?? (event && toInputTime(event.endsAt))
                }
                error={fields?.endsAt}
              />
            </div>
          </Card>

          <Card className="flex flex-col gap-5">
            <h2 className="text-card font-semibold">
              {event ? "Price" : "Seats and price"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {!event && (
                <>
                  <TextField
                    label="Seats"
                    name="capacity"
                    icon={Armchair}
                    inputMode="numeric"
                    required
                    maxLength={4}
                    hint={`1 to ${rules.mostSeats}`}
                    onChange={(change) =>
                      setHall({ ...hall, capacity: change.target.value })
                    }
                    defaultValue={values?.capacity}
                    error={fields?.capacity}
                  />
                  <TextField
                    label="Seats in a row"
                    name="seatsPerRow"
                    icon={LayoutGrid}
                    inputMode="numeric"
                    required
                    maxLength={2}
                    hint={`1 to ${rules.mostSeatsInRow}`}
                    onChange={(change) =>
                      setHall({ ...hall, seatsPerRow: change.target.value })
                    }
                    defaultValue={values?.seatsPerRow ?? "10"}
                    error={fields?.seatsPerRow}
                  />
                </>
              )}
              <TextField
                label="Price in taka"
                name="pricePerTicket"
                icon={Banknote}
                inputMode="decimal"
                required
                disabled={isLocked}
                maxLength={10}
                hint="0 is free"
                defaultValue={values?.pricePerTicket ?? event?.pricePerTicket}
                error={fields?.pricePerTicket}
              />
            </div>
          </Card>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 sm:items-start xl:grid-cols-1">
          <Card className="flex flex-col gap-4">
            <h2 className="text-card font-semibold">Poster</h2>
            <PosterField
              file={poster}
              onPick={setPoster}
              savedUrl={event?.posterUrl}
              isRemoving={isRemoving}
              onRemoveSaved={() =>
                startRemoving(async () => {
                  if (!event) return;
                  const { error } = await removePoster(event.id).catch(keptForm);
                  setNotRemoved(error);
                })
              }
              error={fields?.poster}
            />
          </Card>
          <Card className="flex flex-col gap-4">
            <h2 className="text-card font-semibold">Seat map</h2>
            <HallPreview
              seats={event?.capacity ?? seatNumber(hall.capacity, rules.mostSeats)}
              seatsInRow={
                event?.seatsPerRow ??
                seatNumber(hall.seatsPerRow, rules.mostSeatsInRow)
              }
              front={eventTypes[type].front}
            />
          </Card>
          <div className="sm:col-span-2 xl:col-span-1">
            <Notice
              tone="warning"
              icon={Lock}
              title={isLocked ? "Some things are locked" : "After the first booking"}
            >
              {isLocked
                ? "People booked this event, so date, place and price stay."
                : "Date, place and price are locked. People paid for exactly this."}
            </Notice>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-4 xl:hidden">
        {answer}
        {send}
      </div>
    </form>
  );
}

function seatNumber(text: string, most: number) {
  const number = /^\d{1,4}$/.test(text.trim()) ? Number(text) : 0;
  return number <= most ? number : 0;
}
