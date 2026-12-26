"use client";

import { Notice } from "@/components/ui/notice";
import { Ring } from "@/components/ui/ring";
import { Skeleton } from "@/components/ui/skeleton";
import { QrCode } from "./qr-code";
import { useTicketCode } from "./use-ticket-code";

export function LiveCode({ ticketId }: { ticketId: number }) {
  const { live, problem } = useTicketCode(ticketId);

  if (problem === "EVENT_OVER") {
    return (
      <Notice tone="neutral" title="This event is over">
        The code is not needed any more.
      </Notice>
    );
  }
  if (problem) {
    return (
      <Notice tone="warning" title="The code does not load">
        We try again by ourselves. Until then, tell the ticket number at the
        gate.
      </Notice>
    );
  }
  if (!live) {
    return (
      <div role="status" className="w-full max-w-70">
        <span className="sr-only">Loading the code</span>
        <Skeleton className="aspect-square" />
      </div>
    );
  }

  return (
    <>
      <QrCode
        text={live.text}
        label="Code of your ticket"
        className="w-full max-w-70"
      />
      <div className="flex items-center gap-4 text-left">
        <Ring
          share={live.secondsLeft / live.stepSeconds}
          className="size-14 text-success"
        >
          <span className="text-label font-semibold text-ink tabular-nums">
            {live.secondsLeft}
          </span>
        </Ring>
        <div>
          <p className="font-semibold">New code in {live.secondsLeft} seconds</p>
          <p className="text-label text-ink-muted">
            A screenshot does not work later.
          </p>
        </div>
      </div>
    </>
  );
}
