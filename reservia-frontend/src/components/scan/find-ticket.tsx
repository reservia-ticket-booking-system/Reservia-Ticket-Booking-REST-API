"use client";

import { CircleCheck, Search, Ticket } from "lucide-react";
import { useState } from "react";
import { TicketBadge } from "@/components/booking/status-badge";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import {
  findTicket,
  letIn,
  type FoundTicket,
  type GateAnswer,
} from "@/lib/actions/gate";
import { useAnswer } from "./use-answer";

type FindTicketProps = {
  eventId: number;
  onAnswer: (answer: GateAnswer) => void;
};

export function FindTicket({ eventId, onAnswer }: FindTicketProps) {
  const [ticket, setTicket] = useState<FoundTicket | null>(null);
  const { isWaiting, wait } = useAnswer(onAnswer);

  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const number = String(form.get("number") ?? "").trim().toUpperCase();
      setTicket(null);
      if (!number) {
        return { fields: { number: "Type the number of the ticket." } };
      }
      const found = await findTicket(eventId, number);
      if (found.answer) onAnswer(found.answer);
      setTicket(found.ticket ?? null);
      return {
        values: { number },
        fields:
          found.ticket || found.answer
            ? undefined
            : { number: "No ticket has this number." },
      };
    },
  );

  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-card font-semibold">Phone is dead?</h2>
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-4"
      >
        <TextField
          label="Ticket number"
          name="number"
          icon={Ticket}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          placeholder="RSV-7K2M-9QXA"
          defaultValue={state.values?.number}
          error={state.fields?.number}
        />
        <Button type="submit" variant="secondary" loading={isPending}>
          <Search size={20} aria-hidden />
          Find ticket
        </Button>
      </form>
      {ticket && (
        <div
          role="status"
          className="flex flex-col gap-4 border-t border-line pt-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold break-words">{ticket.name}</p>
              <p className="text-label text-ink-muted">Seat {ticket.seat}</p>
            </div>
            <TicketBadge status={ticket.status} />
          </div>
          {ticket.status === "issued" && (
            <p className="w-full text-label text-ink-muted">
              Check the name on an ID card first. Everybody who saw a photo of
              the ticket knows this number.
            </p>
          )}
          {ticket.status === "issued" && (
            <Button
              loading={isWaiting}
              onClick={() => {
                wait(letIn(ticket));
                setTicket(null);
              }}
            >
              <CircleCheck size={20} aria-hidden />
              Let in
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
