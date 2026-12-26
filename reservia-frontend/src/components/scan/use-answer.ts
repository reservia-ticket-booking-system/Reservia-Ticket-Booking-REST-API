"use client";

import { unstable_rethrow } from "next/navigation";
import { useTransition } from "react";
import type { GateAnswer } from "@/lib/actions/gate";
import { messageFor } from "@/lib/api/messages";

export function useAnswer(onAnswer: (answer: GateAnswer) => void) {
  const [isWaiting, startWaiting] = useTransition();

  function wait(answer: Promise<GateAnswer>) {
    startWaiting(async () => {
      onAnswer(
        await answer.catch((error) => {
          unstable_rethrow(error);
          return {
            kind: "problem" as const,
            ...messageFor("SERVICE_UNAVAILABLE"),
          };
        }),
      );
    });
  }

  return { isWaiting, wait };
}
