"use client";

import { ArrowRight, OctagonX, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { useState, type RefObject } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { TornTicket } from "@/components/motion/torn-ticket";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { askToCancel, cancelEvent } from "@/lib/actions/event-status";
import type { EventBrief } from "@/lib/api/types";
import { rules } from "@/lib/rules";

type Ending = "asked" | "torn";

type StopEventProps = {
  event: Pick<EventBrief, "id" | "name" | "type" | "startsAt">;
  isAdmin: boolean;
  bookings: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStopped: () => void;
  returnTo: RefObject<HTMLElement | null>;
};

type StopFormProps = {
  eventId: number;
  isAsking: boolean;
  onRefused: () => void;
  onDone: (ending: Ending) => void;
};

function StopForm({ eventId, isAsking, onRefused, onDone }: StopFormProps) {
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await (isAsking ? askToCancel : cancelEvent)(
        eventId,
        form,
      );
      if (answer.saved) onDone(isAsking ? "asked" : "torn");
      if (answer.error?.code === "CANCEL_NEEDS_ADMIN") onRefused();
      return answer;
    },
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex w-full flex-col gap-4"
    >
      <TextField
        label={
          isAsking
            ? "Reason, the admin reads this"
            : "Reason, everybody who booked reads this"
        }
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
          <Button variant="secondary">Keep the event</Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={isPending}>
          {isAsking ? (
            <Send size={20} aria-hidden />
          ) : (
            <OctagonX size={20} aria-hidden />
          )}
          {isAsking ? "Ask the admin" : "Cancel for good"}
        </Button>
      </div>
    </form>
  );
}

export function StopEvent({
  event,
  isAdmin,
  bookings,
  isOpen,
  onOpenChange,
  onStopped,
  returnTo,
}: StopEventProps) {
  const [ending, setEnding] = useState<Ending>();
  const [wasRefused, setWasRefused] = useState(false);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [booked, setBooked] = useState(bookings);

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setEnding(undefined);
      setWasRefused(false);
      setBooked(bookings);
    }
  }

  const isAsking = !isAdmin && (booked > 0 || wasRefused);
  const people = booked === 1 ? "1 booking" : `${booked} bookings`;

  const words = {
    ask: {
      title: "Ask to cancel this event?",
      text: `An admin has to say yes, because people booked ${event.name} or still wait for money. The sale closes at once.`,
    },
    cancel: {
      title: "Cancel this event?",
      text:
        booked > 0
          ? `${event.name} has ${people}. All tickets stop working and paid money has to go back. This cannot be undone.`
          : `Nobody booked ${event.name}. This cannot be undone.`,
    },
    asked: {
      title: "The admin knows it now",
      text: "The sale is closed. You get a mail with the answer.",
    },
    torn: {
      title: "The event is cancelled",
      text:
        booked > 0
          ? "Everybody who booked gets a mail. Money to send back waits in Payments."
          : "It is off the website.",
    },
  }[ending ?? (isAsking ? "ask" : "cancel")];

  return (
    <Dialog
      title={words.title}
      description={words.text}
      picture={<TornTicket event={event} state={ending ?? "whole"} />}
      open={isOpen}
      onOpenChange={onOpenChange}
      returnTo={returnTo}
    >
      {ending ? (
        <>
          <DialogClose>
            <Button autoFocus>Done</Button>
          </DialogClose>
          {ending === "torn" && isAdmin && booked > 0 && (
            <Link
              href="/admin/payments?status=refund_due"
              className={buttonStyles("secondary")}
            >
              <ArrowRight size={20} aria-hidden />
              Open payments
            </Link>
          )}
        </>
      ) : (
        <StopForm
          eventId={event.id}
          isAsking={isAsking}
          onRefused={() => setWasRefused(true)}
          onDone={(next) => {
            setEnding(next);
            onStopped();
          }}
        />
      )}
    </Dialog>
  );
}
