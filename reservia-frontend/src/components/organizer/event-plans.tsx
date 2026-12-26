"use client";

import { CalendarClock, OctagonX, Send, Undo2 } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import { RejectRequest } from "@/components/admin/reject-request";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { DateLeaf } from "@/components/motion/date-leaf";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { takeRequestBack } from "@/lib/actions/event-status";
import type { EventBrief } from "@/lib/api/types";
import { formatLongDate, formatTime } from "@/lib/format";
import { MoveEvent } from "./move-event";
import { StopEvent } from "./stop-event";

type EventPlansProps = {
  event: EventBrief;
  isAdmin: boolean;
  organizer: string;
  bookings: number;
  request: { reason: string } | null;
  hasStarted: boolean;
  isOver: boolean;
};

type Work = "move" | "stop" | "reject";

function headlineOf({
  event,
  isAdmin,
  organizer,
  bookings,
  request,
}: EventPlansProps) {
  if (event.cancelledAt) {
    return {
      title: "This event is cancelled",
      text: "It is off the website and cannot be opened again.",
    };
  }
  if (request) {
    return isAdmin
      ? {
          title: `${organizer} wants to cancel this event`,
          text: "The sale is closed until you answer.",
        }
      : {
          title: "You asked to cancel this event",
          text: "The sale is closed until an admin answers.",
        };
  }
  const people = bookings === 1 ? "1 booking" : `${bookings} bookings`;
  if (bookings === 0) {
    return {
      title: "Plans changed?",
      text: "Nobody booked yet. Move the event to a later date or cancel it.",
    };
  }
  return {
    title: "Plans changed?",
    text: isAdmin
      ? `${people}. Everybody gets a mail when you move or cancel the event.`
      : `${people} ${bookings === 1 ? "stays" : "stay"} valid when you move the event. To cancel it, ask an admin.`,
  };
}

export function EventPlans(props: EventPlansProps) {
  const { event, isAdmin, bookings, request, hasStarted, isOver } = props;
  const [work, setWork] = useState<Work>();
  const [saved, setSaved] = useState("");
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement>(null);

  const isCancelled = event.cancelledAt !== null;
  const canMove = !isCancelled && !hasStarted;
  const canStop = !isCancelled && (isAdmin ? !isOver : !hasStarted && !request);
  if (!canMove && !canStop && !isCancelled && !request) return null;

  const { title, text } = headlineOf(props);
  const reason = event.cancelReason ?? request?.reason;

  function open(next: Work, click: MouseEvent<HTMLButtonElement>) {
    opener.current = click.currentTarget;
    setSaved("");
    setWork(next);
  }

  function follow(name: Work) {
    return {
      isOpen: work === name,
      onOpenChange: (isOpen: boolean) => setWork(isOpen ? name : undefined),
    };
  }

  function finish(message: string) {
    opener.current = panel.current;
    setWork(undefined);
    setSaved(message);
  }

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby="plans"
      className="flex flex-col gap-4 rounded-card outline-none"
    >
      {saved && <Notice tone="success" title={saved} />}
      <Card className="flex flex-wrap items-center gap-x-7 gap-y-5">
        <DateLeaf
          iso={event.startsAt}
          tone={isCancelled ? "danger" : "brand"}
        />
        <div className="flex min-w-0 flex-1 basis-64 flex-col items-start gap-2">
          {isCancelled && <Badge tone="danger">Cancelled</Badge>}
          {!isCancelled && request && (
            <Badge tone="warning">Asked to cancel</Badge>
          )}
          {!isCancelled && !request && event.postponedAt && (
            <Badge tone="brand" icon={CalendarClock}>
              New date
            </Badge>
          )}
          <h2 id="plans" className="text-card font-semibold">
            {title}
          </h2>
          <p className="text-label font-semibold">
            {formatLongDate(event.startsAt)}, {formatTime(event.startsAt)}
          </p>
          <p className="text-label text-ink-muted">{text}</p>
          {reason && (
            <p className="max-w-full rounded-control bg-surface-raised px-4 py-2 text-label break-words">
              <strong>Reason:</strong> {reason}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {canMove && (
            <Button
              variant="secondary"
              onClick={(click) => open("move", click)}
            >
              <CalendarClock size={20} aria-hidden />
              Move the date
            </Button>
          )}
          {request && !isAdmin && (
            <ConfirmDialog
              tone="success"
              title="Take the request back?"
              text="The event goes on. Switch the sale on again when you are ready."
              yes="Yes, keep the event"
              no="Not yet"
              icon={Undo2}
              action={() => takeRequestBack(event.id)}
              trigger={
                <Button variant="secondary">
                  <Undo2 size={20} aria-hidden />
                  Take it back
                </Button>
              }
            />
          )}
          {request && isAdmin && (
            <Button
              variant="secondary"
              onClick={(click) => open("reject", click)}
            >
              <Undo2 size={20} aria-hidden />
              Say no
            </Button>
          )}
          {canStop && (
            <Button
              variant="danger-outline"
              onClick={(click) => open("stop", click)}
            >
              {isAdmin || bookings === 0 ? (
                <OctagonX size={20} aria-hidden />
              ) : (
                <Send size={20} aria-hidden />
              )}
              {isAdmin || bookings === 0 ? "Cancel event" : "Ask to cancel"}
            </Button>
          )}
        </div>
      </Card>
      <MoveEvent
        event={event}
        onMoved={() =>
          finish("The new date is saved. Everybody who booked gets a mail.")
        }
        returnTo={opener}
        {...follow("move")}
      />
      <StopEvent
        event={event}
        isAdmin={isAdmin}
        bookings={bookings}
        onStopped={() => {
          opener.current = panel.current;
        }}
        returnTo={opener}
        {...follow("stop")}
      />
      <RejectRequest
        eventId={event.id}
        onRejected={() =>
          finish("The event goes on. The organizer gets a mail.")
        }
        returnTo={opener}
        {...follow("reject")}
      />
    </section>
  );
}
