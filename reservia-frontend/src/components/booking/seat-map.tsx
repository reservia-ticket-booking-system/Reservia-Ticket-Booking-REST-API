"use client";

import { Box, Minus, Plus } from "lucide-react";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import type { EventType } from "@/lib/api/types";
import {
  aisleAfter,
  countColumns,
  type SeatRow,
  type ShownSeat,
} from "@/lib/seat-rows";
import { SeatLegend } from "./seat-legend";
import { SeatRowLine } from "./seat-row-line";

const easyToTap = 32;
const biggestSeat = 56;
const fewColumns = 6;

function labelSize(share: number) {
  return `max(0px, min(var(--seat) * ${share}, (var(--seat) - 1.25rem) * 9))`;
}

function tiltedMap(height: string) {
  return {
    transform: `perspective(max(40rem, ${height} * 2.4)) rotateX(40deg) scale(0.85)`,
    marginTop: `calc(${height} * -0.16)`,
    marginBottom: `calc(${height} * -0.1)`,
  };
}

type SeatMapProps = {
  rows: SeatRow[];
  front: string;
  type?: EventType;
  starts3d?: boolean;
  mine?: string;
  canPickBlocked?: boolean;
  onPick: (seat: ShownSeat) => void;
};

export function SeatMap({
  rows,
  front,
  type,
  starts3d = false,
  mine = "Held by you",
  canPickBlocked = false,
  onPick,
}: SeatMapProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [is3d, setIs3d] = useState(starts3d);
  const [lastSeat, setLastSeat] = useState<number | null>(null);

  const columns = countColumns(rows);
  const aisle = aisleAfter(columns, type);
  const lines = columns + (aisle < columns ? 1 : 0);
  const seatSize = `calc(min(3rem, (100cqw - 3rem) / ${lines}) * ${zoom})`;
  const sizes = {
    "--seat": seatSize,
    "--label": labelSize(0.38),
    "--small-label": labelSize(0.28),
  } as CSSProperties;
  const seatLabel = columns > fewColumns ? "columnNumber" : "seatNumber";
  const seats = rows.flatMap((row) => row.seats);
  const tabStop =
    seats.find(({ id }) => id === lastSeat)?.id ??
    (seats.find((seat) => seat.availability === "Available") ?? seats[0])?.id ??
    null;

  const buttonOf = (id: number) =>
    frame.current?.querySelector<HTMLElement>(`[data-seat="${id}"]`);

  function zoomTo(wanted: number, seat?: HTMLElement | null) {
    const box = frame.current;
    const sample = seat ?? box?.querySelector<HTMLElement>("[data-seat]");
    if (!box || !sample) return;

    const most = Math.max(1, (zoom * biggestSeat) / sample.offsetWidth);
    const x = (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth;
    const y = (box.scrollTop + box.clientHeight / 2) / box.scrollHeight;
    flushSync(() => setZoom(Math.min(most, Math.max(1, wanted))));

    if (seat) {
      const place = seat.getBoundingClientRect();
      const view = box.getBoundingClientRect();
      box.scrollBy(
        place.x + place.width / 2 - view.x - view.width / 2,
        place.y + place.height / 2 - view.y - view.height / 2,
      );
    } else {
      box.scrollTo(
        x * box.scrollWidth - box.clientWidth / 2,
        y * box.scrollHeight - box.clientHeight / 2,
      );
    }
  }

  function pick(event: MouseEvent<HTMLElement>) {
    const button = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-seat]",
    );
    const seat = seats.find(({ id }) => id === Number(button?.dataset.seat));
    if (!button || !seat) return;

    const isTouch =
      (event.nativeEvent as unknown as PointerEvent).pointerType === "touch";
    if (isTouch && button.offsetWidth < easyToTap) {
      zoomTo((zoom * 44) / button.offsetWidth, button);
      return;
    }
    setLastSeat(seat.id);
    const isTaken =
      seat.availability === "Unavailable" ||
      (seat.availability === "Blocked" && !canPickBlocked);
    if (!isTaken && seat.mark !== "busy") onPick(seat);
  }

  function move(event: KeyboardEvent<HTMLElement>) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    const step = steps[event.key];
    const id = Number((event.target as HTMLElement).dataset.seat);
    const rowIndex = rows.findIndex((row) =>
      row.seats.some((seat) => seat.id === id),
    );
    if (!step || rowIndex < 0) return;

    event.preventDefault();
    const row = rows[rowIndex].seats;
    const place = row.findIndex((seat) => seat.id === id);
    const next = step[0]
      ? rows[rowIndex + step[0]]?.seats.reduce((best, seat) => {
          const gap = (one: ShownSeat) =>
            Math.abs(one.columnNumber - row[place].columnNumber);
          return gap(seat) < gap(best) ? seat : best;
        })
      : row[place + step[1]];
    if (!next) return;

    setLastSeat(next.id);
    buttonOf(next.id)?.focus();
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        ref={frame}
        className="@container max-h-[70dvh] overflow-auto overscroll-x-contain"
      >
        <div
          role="group"
          aria-label="Seats"
          data-view={is3d ? "3d" : "flat"}
          onClick={pick}
          onKeyDown={move}
          style={{
            ...sizes,
            gridTemplateColumns: `1.5rem repeat(${lines}, var(--seat)) 1.5rem`,
            ...(is3d && tiltedMap(`${seatSize} * ${rows.length}`)),
          }}
          className="mx-auto grid w-fit py-1 transition-transform duration-600 motion-safe:animate-map-in"
        >
          <div
            aria-hidden
            className="col-span-full mb-5 flex flex-col items-center gap-4"
          >
            <span className="h-2.5 w-3/5 rounded-full bg-line-strong" />
            <span className="font-mono text-xs tracking-[0.25em] text-ink-muted uppercase">
              {front}
            </span>
          </div>
          {rows.map((row) => (
            <SeatRowLine
              key={row.letter}
              row={row}
              aisleAfter={aisle}
              mine={mine}
              canPickBlocked={canPickBlocked}
              label={type && seatLabel}
              tabStop={
                row.seats.some((seat) => seat.id === tabStop) ? tabStop : null
              }
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {columns > fewColumns && (
          <p className="w-full text-label text-ink-muted lg:sr-only">
            Zoom in to pick a seat
          </p>
        )}
        <Button
          variant="secondary"
          aria-pressed={is3d}
          onClick={() => setIs3d(!is3d)}
          className="aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink mr-auto"
        >
          <Box size={20} aria-hidden />
          3D view
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Zoom out"
          onClick={() => zoomTo(zoom / 1.5)}
        >
          <Minus size={20} aria-hidden />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Zoom in"
          onClick={() => zoomTo(zoom * 1.5)}
        >
          <Plus size={20} aria-hidden />
        </Button>
      </div>
      <SeatLegend mine={mine} />
    </div>
  );
}
