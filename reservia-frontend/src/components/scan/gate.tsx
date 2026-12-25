"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { scanCode, type GateAnswer } from "@/lib/actions/gate";
import { FindTicket } from "./find-ticket";
import { GateResult } from "./gate-result";
import { ScanCamera } from "./scan-camera";
import { useAnswer } from "./use-answer";
import { useGateCount } from "./use-gate-count";

type GateProps = { eventId: number; sold: number | null };

export function Gate({ eventId, sold }: GateProps) {
  const [answer, setAnswer] = useState<GateAnswer | null>(null);
  const { count, addOne } = useGateCount(eventId);
  const { isWaiting, wait } = useAnswer(show);

  function show(next: GateAnswer) {
    if (next.kind === "welcome") addOne();
    navigator.vibrate?.(next.kind === "welcome" ? 80 : [80, 60, 80]);
    setAnswer(next);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <ScanCamera
        isPaused={isWaiting || answer !== null}
        onCode={(code) => wait(scanCode(eventId, code))}
      />
      <div className="flex flex-col gap-6">
        <FindTicket eventId={eventId} onAnswer={show} />
        <Card className="flex flex-col gap-4">
          <h2 className="text-card font-semibold">At the gate</h2>
          <p className="flex items-baseline justify-between gap-4">
            <span className="text-ink-muted">Came in</span>
            <span className="text-2xl font-bold">
              {count}
              {sold !== null && ` / ${sold}`}
            </span>
          </p>
          {sold !== null && (
            <span
              aria-hidden
              className="h-2 overflow-hidden rounded-full bg-surface-raised"
            >
              <span
                className="block h-full origin-left rounded-full bg-success transition-transform duration-280"
                style={{ transform: `scaleX(${Math.min(1, count / Math.max(1, sold))})` }}
              />
            </span>
          )}
          <p className="text-label text-ink-muted">Counted on this phone</p>
        </Card>
      </div>
      <GateResult answer={answer} onNext={() => setAnswer(null)} />
    </div>
  );
}
