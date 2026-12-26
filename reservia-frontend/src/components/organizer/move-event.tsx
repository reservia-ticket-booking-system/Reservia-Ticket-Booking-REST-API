"use client";

import { ArrowRight, CalendarClock, CalendarDays, Pencil } from "lucide-react";
import { useState, type RefObject } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { DateLeaf } from "@/components/motion/date-leaf";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { postponeEvent } from "@/lib/actions/event-status";
import type { EventBrief } from "@/lib/api/types";
import { fromInputTime, toInputTime } from "@/lib/format";
import { rules } from "@/lib/rules";

const day = 86_400_000;

const jumps = [
  { name: "1 day", time: day },
  { name: "1 week", time: 7 * day },
  { name: "4 weeks", time: 28 * day },
];

function later(iso: string, time: number) {
  return toInputTime(new Date(new Date(iso).getTime() + time).toISOString());
}

type MoveEventProps = {
  event: Pick<EventBrief, "id" | "name" | "startsAt" | "endsAt">;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onMoved: () => void;
  returnTo: RefObject<HTMLElement | null>;
};

type MoveFormProps = Pick<MoveEventProps, "event" | "onMoved">;

function MoveForm({ event, onMoved }: MoveFormProps) {
  const [startsAt, setStartsAt] = useState(() =>
    later(event.startsAt, 7 * day),
  );
  const [endsAt, setEndsAt] = useState(() => later(event.endsAt, 7 * day));
  const [shown, setShown] = useState(startsAt);
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await postponeEvent(event.id, form);
      if (answer.saved) onMoved();
      return answer;
    },
  );

  function pickStart(value: string) {
    setStartsAt(value);
    if (!value) return;
    const time =
      Date.parse(fromInputTime(value)) - new Date(event.startsAt).getTime();
    setShown(value);
    setEndsAt(later(event.endsAt, time));
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex w-full flex-col gap-4"
    >
      <div className="flex items-center justify-center gap-2 rounded-card bg-surface-raised px-1 py-6 sm:gap-5">
        <DateLeaf iso={event.startsAt} tone="neutral" />
        <ArrowRight
          aria-hidden
          className="size-5 shrink-0 text-ink-muted sm:size-7"
        />
        <DateLeaf iso={fromInputTime(shown)} />
      </div>
      <div
        role="group"
        aria-label="Move it by"
        className="flex flex-wrap gap-2"
      >
        {jumps.map(({ name, time }) => (
          <Button
            key={name}
            variant="secondary"
            className="flex-1 px-2!"
            aria-pressed={startsAt === later(event.startsAt, time)}
            onClick={() => pickStart(later(event.startsAt, time))}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="grid gap-4">
        <TextField
          label="New start"
          name="startsAt"
          type="datetime-local"
          icon={CalendarDays}
          required
          min={toInputTime(event.startsAt)}
          value={startsAt}
          onChange={(change) => pickStart(change.target.value)}
          error={state.fields?.startsAt}
        />
        <TextField
          label="New end"
          name="endsAt"
          type="datetime-local"
          icon={CalendarDays}
          required
          value={endsAt}
          onChange={(change) => setEndsAt(change.target.value)}
          error={state.fields?.endsAt}
        />
      </div>
      <TextField
        label="Reason, everybody who booked reads this"
        name="reason"
        icon={Pencil}
        required
        autoComplete="off"
        maxLength={rules.reasonLetters}
        defaultValue={state.values?.reason}
        error={state.fields?.reason}
      />
      <FormError error={state.error} />
      <div className="flex flex-wrap gap-3">
        <DialogClose>
          <Button variant="secondary">Keep the date</Button>
        </DialogClose>
        <Button type="submit" loading={isPending}>
          <CalendarClock size={20} aria-hidden />
          Move the event
        </Button>
      </div>
    </form>
  );
}

export function MoveEvent({
  event,
  isOpen,
  onOpenChange,
  onMoved,
  returnTo,
}: MoveEventProps) {
  return (
    <Dialog
      title="Move it to a later date"
      description="All bookings and tickets stay valid. Whoever cannot come may cancel and gets the money back."
      open={isOpen}
      onOpenChange={onOpenChange}
      returnTo={returnTo}
    >
      <MoveForm event={event} onMoved={onMoved} />
    </Dialog>
  );
}
