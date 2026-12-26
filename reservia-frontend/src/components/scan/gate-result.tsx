"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { CircleCheck, OctagonX, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GateAnswer } from "@/lib/actions/gate";
import { formatMoment } from "@/lib/format";

function wordsFor(answer: GateAnswer) {
  switch (answer.kind) {
    case "welcome":
      return { title: "Welcome", text: "The ticket is good." };
    case "used":
      return {
        title: "Already used",
        text: answer.at
          ? `Came in on ${formatMoment(answer.at)}`
          : "Somebody came in with this ticket.",
      };
    case "wrongEvent":
      return {
        title: "Wrong event",
        text: answer.event
          ? `This ticket is for ${answer.event}.`
          : "This ticket is for another event.",
      };
    case "oldCode":
      return {
        title: "Old code",
        text: "It may be a screenshot. Ask for the live ticket.",
      };
    case "cancelled":
      return { title: "Cancelled ticket", text: "It does not open the gate." };
    case "notTicket":
      return {
        title: "Not a Reservia ticket",
        text: "Ask for the ticket page.",
      };
    case "problem":
      return { title: answer.title, text: answer.text };
  }
}

type GateResultProps = { answer: GateAnswer | null; onNext: () => void };

export function GateResult({ answer, onNext }: GateResultProps) {
  if (!answer) return null;

  const isGood = answer.kind === "welcome";
  const { title, text } = wordsFor(answer);
  const Icon = isGood ? CircleCheck : OctagonX;
  const facts =
    "seat" in answer && answer.seat
      ? [
          { name: "Seat", value: answer.seat },
          { name: "Name", value: answer.name },
        ]
      : [];

  return (
    <RadixDialog.Root open onOpenChange={onNext}>
      <RadixDialog.Portal>
        <RadixDialog.Content
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-y-auto p-6 text-center text-white outline-none data-[state=open]:animate-fade-in ${isGood ? "bg-[#1f7a4a]" : "bg-[#b42318]"}`}
        >
          <Icon
            aria-hidden
            strokeWidth={2}
            className="size-40 shrink-0 motion-safe:animate-flip-in"
          />
          <RadixDialog.Title className="font-display text-headline font-bold">
            {title}
          </RadixDialog.Title>
          <RadixDialog.Description className="max-w-md text-lg">
            {text}
          </RadixDialog.Description>
          {facts.length > 0 && (
            <dl className="flex flex-wrap items-start justify-center gap-x-12 gap-y-4">
              {facts.map(({ name, value }) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd className="font-display text-title font-bold break-words">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <Button
            variant="secondary"
            size="large"
            autoFocus
            onClick={onNext}
            className="bg-white! text-[#16171b]!"
          >
            <QrCode size={20} aria-hidden />
            Next person
          </Button>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
