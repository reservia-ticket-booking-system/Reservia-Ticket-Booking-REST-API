"use client";

import { ArrowRight, LogIn } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { startTransition, useRef, useState, useTransition } from "react";
import { eventTypes } from "@/components/events/event-types";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { TimerPill } from "@/components/ui/timer-pill";
import {
  holdSeat,
  releaseSeat,
  startBooking,
  type SeatAnswer,
} from "@/lib/actions/booking";
import { messageFor } from "@/lib/api/messages";
import type { EventType, Hold, MapSeat } from "@/lib/api/types";
import type { Problem } from "@/lib/form-state";
import { formatList, formatMoney } from "@/lib/format";
import {
  firstToEnd,
  toHeldSeat,
  withTimeLeft,
  type HeldSeat,
} from "@/lib/held-seats";
import {
  changeSeat,
  changeSeats,
  toRows,
  type SeatChange,
} from "@/lib/seat-rows";
import { BookingSteps } from "./booking-steps";
import { ChosenSeats } from "./chosen-seats";
import { LastMinute } from "./last-minute";
import { LoginToPick, loginLink } from "./login-to-pick";
import { SeatMap } from "./seat-map";
import { useLiveSeats, type LiveSeat } from "./use-live-seats";

function problemFor(code: string): Problem {
  return { code, ...messageFor(code) };
}

async function safely(answer: Promise<SeatAnswer>): Promise<SeatAnswer> {
  return answer.catch((error) => {
    unstable_rethrow(error);
    return { problem: problemFor("SERVICE_UNAVAILABLE") };
  });
}

type SeatPickerProps = {
  eventId: number;
  subtitle: string;
  type: EventType;
  price: number;
  seats: MapSeat[];
  holds: Hold[];
  isGuest: boolean;
};

export function SeatPicker({
  eventId,
  subtitle,
  type,
  price,
  seats,
  holds,
  isGuest,
}: SeatPickerProps) {
  const router = useRouter();
  const [loaded, setLoaded] = useState(seats);
  const [rows, setRows] = useState(() => toRows(seats));
  const [held, setHeld] = useState(() => holds.map(toHeldSeat));
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isLeaving, startLeaving] = useTransition();
  const [wanted, setWanted] = useState({ seatNumber: "", isOpen: false });
  const wantedButton = useRef<HTMLElement>(null);

  if (loaded !== seats) {
    setLoaded(seats);
    setRows(toRows(seats));
    setHeld(holds.map(toHeldSeat));
  }

  const isLive = useLiveSeats(eventId, showChanges);
  const chosen = held.filter((seat) => !seat.bookingId);
  const booked = held.filter((seat) => seat.bookingId);
  const first = firstToEnd(chosen);

  function endTime() {
    setProblem(problemFor("HOLD_ENDED"));
    router.refresh();
  }

  function showChanges(changed: LiveSeat[]) {
    setRows((now) => {
      const changes = new Map<number, SeatChange>(
        changed.map(({ id, availability }) => [id, { availability }]),
      );
      for (const { id, availability } of now.flatMap((row) => row.seats)) {
        if (availability === "Held by you") changes.delete(id);
      }
      return changeSeats(now, changes);
    });

    const busy = new Set(
      rows.flatMap((row) =>
        row.seats.filter(({ mark }) => mark === "busy").map(({ id }) => id),
      ),
    );
    const mine = new Set(held.map((seat) => seat.seatId));
    const isLost = changed.some(
      ({ id, availability }) =>
        availability === "Available" && mine.has(id) && !busy.has(id),
    );
    if (isLost) endTime();
  }

  async function take(seatId: number) {
    const { hold, problem: failed } = await safely(holdSeat(seatId));
    if (hold) {
      setHeld((now) => [...withTimeLeft(now), toHeldSeat(hold)]);
      setRows((now) =>
        changeSeat(now, seatId, { availability: "Held by you" }),
      );
    }
    return failed;
  }

  async function giveBack(seat: HeldSeat) {
    const { problem: failed } = await safely(releaseSeat(seat.holdId));
    if (!failed) {
      setHeld((now) =>
        withTimeLeft(now.filter(({ holdId }) => holdId !== seat.holdId)),
      );
      setRows((now) =>
        changeSeat(now, seat.seatId, { availability: "Available" }),
      );
    }
    return failed;
  }

  function pick({ id, seatNumber }: { id: number; seatNumber: string }) {
    if (isGuest) {
      wantedButton.current = document.querySelector(`[data-seat="${id}"]`);
      setWanted({ seatNumber, isOpen: true });
      return;
    }
    const mine = held.find((seat) => seat.seatId === id);
    if (mine?.bookingId) {
      setProblem(problemFor("HOLD_IN_BOOKING"));
      return;
    }
    setProblem(null);
    setRows((now) => changeSeat(now, id, { mark: "busy" }));

    startTransition(async () => {
      const failed = await (mine ? giveBack(mine) : take(id));
      setRows((now) =>
        changeSeat(now, id, { mark: failed ? "refused" : undefined }),
      );
      if (failed) {
        const title = failed.title.replace("This seat", `Seat ${seatNumber}`);
        setProblem({ ...failed, title });
      }
    });
  }

  function goOn() {
    setProblem(null);
    startLeaving(async () => {
      const { problem: failed } = await safely(
        startBooking(chosen.map((seat) => seat.holdId)),
      );
      if (failed) setProblem(failed);
    });
  }

  const goOnButton = isGuest ? (
    <Link href={loginLink(eventId)} className={buttonStyles("primary", "large")}>
      <LogIn size={20} aria-hidden />
      Log in to book
    </Link>
  ) : (
    <Button
      size="large"
      loading={isLeaving}
      disabled={chosen.length === 0}
      onClick={goOn}
    >
      {!isLeaving && <ArrowRight size={20} aria-hidden />}
      Continue
    </Button>
  );

  return (
    <>
      <BookingSteps current={1}>
        {first && (
          <TimerPill
            key={first.holdId}
            seconds={first.seconds}
            onEnd={endTime}
          />
        )}
      </BookingSteps>
      {first && (
        <LastMinute
          key={first.holdId}
          seconds={first.seconds}
          action={goOnButton}
        />
      )}
      <PageTitle
        text={subtitle}
        action={
          <p
            role="status"
            className={`flex items-center gap-2 rounded-full px-3 py-1 text-label font-semibold ${isLive ? "bg-success-soft text-success" : "bg-neutral-soft text-ink-muted"}`}
          >
            <span aria-hidden className="size-2 rounded-full bg-current" />
            {isLive ? "Live" : "Connecting"}
          </p>
        }
      >
        Choose your seats
      </PageTitle>
      {isGuest && (
        <LoginToPick
          eventId={eventId}
          {...wanted}
          onClose={() => setWanted({ ...wanted, isOpen: false })}
          returnTo={wantedButton}
        />
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <Card>
          <SeatMap
            rows={rows}
            front={eventTypes[type].front}
            type={type}
            onPick={pick}
          />
        </Card>
        <div className="flex flex-col gap-4 lg:sticky lg:top-28">
          {problem && (
            <Notice tone="danger" title={problem.title} urgent>
              {problem.text}
            </Notice>
          )}
          {booked.length > 0 && (
            <Notice
              tone="brand"
              title={`You already booked ${formatList(booked.map((seat) => seat.seatNumber))}`}
              action={
                <Link
                  href={`/bookings/${booked[0].bookingId}/pay`}
                  className={buttonStyles("secondary")}
                >
                  Open booking
                </Link>
              }
            />
          )}
          <ChosenSeats
            chosen={chosen}
            price={price}
            onRemove={({ seatId, seatNumber }) =>
              pick({ id: seatId, seatNumber })
            }
          >
            <div className={`grid ${chosen.length > 0 ? "max-lg:hidden" : ""}`}>
              {goOnButton}
            </div>
          </ChosenSeats>
        </div>
      </div>
      {chosen.length > 0 && (
        <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 py-3 md:-mx-16 md:px-16 lg:hidden">
          <p className="min-w-0">
            <span className="block truncate font-mono font-semibold">
              {chosen.map((seat) => seat.seatNumber).join(", ")}
            </span>
            <span className="text-label text-ink-muted">
              {chosen.length} {chosen.length === 1 ? "seat" : "seats"} ·{" "}
              {formatMoney(price * chosen.length)}
            </span>
          </p>
          {goOnButton}
        </div>
      )}
    </>
  );
}
