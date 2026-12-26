"use client";

import type { ReactNode } from "react";
import { Notice } from "@/components/ui/notice";
import { useCountdown } from "@/components/ui/use-countdown";

type LastMinuteProps = { seconds: number; action?: ReactNode };

export function LastMinute({ seconds, action }: LastMinuteProps) {
  const left = useCountdown(seconds);
  if (left >= 60 || left === 0) return null;

  return (
    <Notice tone="warning" title="Less than a minute left" action={action}>
      Continue now, or the seats are free for everybody.
    </Notice>
  );
}
