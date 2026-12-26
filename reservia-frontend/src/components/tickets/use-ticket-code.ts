"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import type { TicketKey } from "@/lib/api/types";
import { makeTicketCode, stepAt } from "@/lib/ticket-code";

type KeyAnswer = TicketKey | { code: string };

type LiveCode = { text: string; secondsLeft: number; stepSeconds: number };

const secondsToRetry = 5;

export function useTicketCode(ticketId: number) {
  const router = useRouter();
  const [live, setLive] = useState<LiveCode | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const loadPageAgain = useEffectEvent(() => router.refresh());

  useEffect(() => {
    let saved: { key: TicketKey; clockGap: number } | null = null;
    let shown = { step: -1, text: "" };
    let nextLoad = 0;
    let isLoading = false;
    let isOpen = true;

    async function load() {
      isLoading = true;
      const answer = await fetch(`/api/tickets/${ticketId}/code`)
        .then((response) => response.json() as Promise<KeyAnswer>)
        .catch(() => ({ code: "SERVICE_UNAVAILABLE" }));
      isLoading = false;
      if (!isOpen) return;

      if ("key" in answer) {
        saved = { key: answer, clockGap: answer.serverTime - Date.now() };
        nextLoad = Date.now() + answer.stepSeconds * 1000;
        setProblem(null);
        return;
      }
      nextLoad = Date.now() + secondsToRetry * 1000;
      if (answer.code === "UNAUTHORIZED" || answer.code === "TICKET_NOT_VALID") {
        loadPageAgain();
      }
      if (!saved || answer.code === "TICKET_NOT_VALID") setProblem(answer.code);
    }

    async function show() {
      if (document.visibilityState !== "visible") return;
      if (!isLoading && Date.now() >= nextLoad) void load();
      if (!saved) return;

      const { key, clockGap } = saved;
      const now = Date.now() + clockGap;
      const step = stepAt(now, key.stepSeconds);
      if (step !== shown.step) {
        shown = { step, text: await makeTicketCode(key, step) };
        if (!isOpen) return;
      }
      const passed = Math.floor(now / 1000) % key.stepSeconds;
      setLive({
        text: shown.text,
        secondsLeft: key.stepSeconds - passed,
        stepSeconds: key.stepSeconds,
      });
    }

    void show();
    const timer = setInterval(() => void show(), 500);
    return () => {
      isOpen = false;
      clearInterval(timer);
    };
  }, [ticketId]);

  return { live, problem };
}
