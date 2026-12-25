"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { SeatAvailability } from "@/lib/api/types";

export type LiveSeat = { id: number; availability: SeatAvailability };

const secondsToRetry = 5;

export function useLiveSeats(
  eventId: number,
  onChange: (seats: LiveSeat[]) => void,
) {
  const [isLive, setIsLive] = useState(false);
  const change = useEffectEvent(onChange);

  useEffect(() => {
    let source: EventSource;
    let retry: ReturnType<typeof setTimeout>;

    function open() {
      source = new EventSource(`/api/events/${eventId}/live`);
      const read = (event: MessageEvent<string>) => {
        setIsLive(true);
        change((JSON.parse(event.data) as { seats: LiveSeat[] }).seats);
      };
      source.addEventListener("all", read);
      source.addEventListener("changed", read);
      source.onerror = () => {
        setIsLive(false);
        if (source.readyState === EventSource.CLOSED) {
          retry = setTimeout(open, secondsToRetry * 1000);
        }
      };
    }

    open();
    return () => {
      clearTimeout(retry);
      source.close();
      setIsLive(false);
    };
  }, [eventId]);

  return isLive;
}
