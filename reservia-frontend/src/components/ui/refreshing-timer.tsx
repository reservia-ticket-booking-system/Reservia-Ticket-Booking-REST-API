"use client";

import { useRouter } from "next/navigation";
import { TimerPill } from "./timer-pill";

type RefreshingTimerProps = { seconds: number; className?: string };

export function RefreshingTimer(props: RefreshingTimerProps) {
  const router = useRouter();
  return <TimerPill {...props} onEnd={() => router.refresh()} />;
}
