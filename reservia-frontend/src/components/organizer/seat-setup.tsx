"use client";

import {
  Accessibility,
  Armchair,
  CircleCheck,
  Hand,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { useState, useTransition } from "react";
import { SeatMap } from "@/components/booking/seat-map";
import {
  useLiveSeats,
  type LiveSeat,
} from "@/components/booking/use-live-seats";
import { eventTypes } from "@/components/events/event-types";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { SelectField } from "@/components/ui/select-field";
import { StatTile } from "@/components/ui/stat-tile";
import {
  changeSeats as saveSeats,
  deleteSeats,
  type SeatChange,
  type SeatsAnswer,
} from "@/lib/actions/seats";
import type { EventType, MapSeat } from "@/lib/api/types";
import type { Problem } from "@/lib/form-state";
import { rules } from "@/lib/rules";
import { changeSeats, toRows, type ShownSeat } from "@/lib/seat-rows";
import { AddSeat } from "./add-seat";

type SeatSetupProps = {
  eventId: number;
  name: string;
  type: EventType;
  sold: number;
  seats: MapSeat[];
};

const everySeat = "every";
const namesShown = 12;

function namesOf(seats: ShownSeat[]) {
  const names = seats.slice(0, namesShown).map((seat) => seat.seatNumber);
  const more = seats.length - names.length;
  return names.join(", ") + (more > 0 ? ` and ${more} more` : "");
}

function count(seats: ShownSeat[], availability: ShownSeat["availability"]) {
  return seats.filter((seat) => seat.availability === availability).length;
}

export function SeatSetup({
  eventId,
  name,
  type,
  sold,
  seats,
}: SeatSetupProps) {
  const [loaded, setLoaded] = useState(seats);
  const [rows, setRows] = useState(() => toRows(seats));
  const [chosenIds, setChosenIds] = useState<number[]>([]);
  const [problem, setProblem] = useState<Problem>();
  const [saved, setSaved] = useState("");
  const [isSaving, startSaving] = useTransition();

  if (loaded !== seats) {
    setLoaded(seats);
    setRows(toRows(seats));
  }

  useLiveSeats(eventId, (changed: LiveSeat[]) =>
    setRows((now) =>
      changeSeats(
        now,
        new Map(changed.map(({ id, availability }) => [id, { availability }])),
      ),
    ),
  );

  const all = rows.flatMap((row) => row.seats);
  const marked = new Set(chosenIds);
  const chosen = all.filter(
    (seat) => marked.has(seat.id) && seat.availability !== "Unavailable",
  );
  const shownRows = changeSeats(
    rows,
    new Map(chosen.map(({ id }) => [id, { availability: "Held by you" }])),
  );
  const unavailable = count(all, "Unavailable");
  const hasChosen = chosen.length > 0;
  const tooManyToDelete = chosen.length > rules.deletesAtOnce;
  const allAccessible = hasChosen && chosen.every((seat) => seat.isAccessible);

  function pick({ id }: ShownSeat) {
    setSaved("");
    setProblem(undefined);
    setChosenIds(
      marked.has(id)
        ? chosenIds.filter((other) => other !== id)
        : [...chosenIds, id],
    );
  }

  function pickMany(letter: string) {
    const wanted =
      letter === everySeat
        ? all
        : (rows.find((one) => one.letter === letter)?.seats ?? []);
    const free = wanted.filter((seat) => seat.availability !== "Unavailable");
    setSaved("");
    setProblem(undefined);
    setChosenIds(free.map(({ id }) => id));
  }

  function finish({ done, problem: found }: SeatsAnswer, what: string) {
    const finished = new Set(done);
    setChosenIds((now) => now.filter((id) => !finished.has(id)));
    setProblem(found);
    setSaved(
      done.length > 0
        ? `${done.length} ${done.length === 1 ? "seat is" : "seats are"} ${what}.`
        : "",
    );
  }

  function change(next: SeatChange, what: string) {
    startSaving(async () =>
      finish(
        await saveSeats(
          eventId,
          chosen.map(({ id }) => id),
          next,
        ).catch((error) => ({ done: [], problem: keptForm(error).error })),
        what,
      ),
    );
  }

  return (
    <>
      <PageTitle
        text={`${name} · ${all.length} seats`}
        action={
          <AddSeat
            eventId={eventId}
            onSaved={(text) => {
              setProblem(undefined);
              setSaved(text);
            }}
          />
        }
      >
        Seats
      </PageTitle>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          tone="success"
          icon={Armchair}
          label="Available"
          note="now"
          value={count(all, "Available")}
        />
        <StatTile
          tone="neutral"
          icon={Ticket}
          label="Sold"
          note="paid"
          value={sold}
        />
        <StatTile
          tone="danger"
          icon={X}
          label="Blocked"
          note="not for sale"
          value={count(all, "Blocked")}
        />
        <StatTile
          tone="brand"
          icon={Hand}
          label="Held"
          note="right now"
          value={Math.max(0, unavailable - sold)}
        />
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            label="Choose many seats"
            value=""
            onChange={(event) => pickMany(event.target.value)}
            className="w-full sm:w-52"
          >
            <option value="">Pick a row</option>
            <option value={everySeat}>Every seat</option>
            {rows.map(({ letter }) => (
              <option key={letter} value={letter}>
                Row {letter}
              </option>
            ))}
          </SelectField>
          <Button
            variant="secondary"
            disabled={!hasChosen}
            loading={isSaving}
            onClick={() => change({ status: "blocked" }, "blocked")}
          >
            <X size={20} aria-hidden />
            Block
          </Button>
          <Button
            variant="secondary"
            disabled={!hasChosen}
            loading={isSaving}
            onClick={() => change({ status: "available" }, "open")}
          >
            <CircleCheck size={20} aria-hidden />
            Open
          </Button>
          <Button
            variant="secondary"
            disabled={!hasChosen}
            loading={isSaving}
            aria-pressed={allAccessible}
            onClick={() =>
              change(
                { isAccessible: !allAccessible },
                allAccessible ? "normal seats again" : "for wheelchairs",
              )
            }
            className="aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
          >
            <Accessibility size={20} aria-hidden />
            Wheelchair
          </Button>
          <ConfirmDialog
            title={`Delete ${chosen.length} ${chosen.length === 1 ? "seat" : "seats"}?`}
            text="The seats go away from the map. To close them for a while, block them instead."
            yes="Yes, delete"
            no="Keep them"
            icon={Trash2}
            action={async () => {
              finish(await deleteSeats(chosen.map(({ id }) => id)), "deleted");
              return {};
            }}
            trigger={
              <Button
                variant="danger-outline"
                disabled={!hasChosen || tooManyToDelete}
              >
                <Trash2 size={20} aria-hidden />
                Delete
              </Button>
            }
          />
        </div>
        <p role="status" className="text-label font-semibold break-words">
          {hasChosen
            ? `${chosen.length} ${chosen.length === 1 ? "seat" : "seats"} chosen: ${namesOf(chosen)}.`
            : "Tap seats on the map to choose them."}
          {tooManyToDelete &&
            ` You can delete up to ${rules.deletesAtOnce} at once.`}
        </p>
        <FormError error={problem} />
        {saved && <Notice tone="success" title={saved} />}
      </Card>

      <Card>
        <SeatMap
          rows={shownRows}
          front={eventTypes[type].front}
          type={type}
          mine="Chosen"
          canPickBlocked
          onPick={pick}
        />
      </Card>
      <Notice tone="neutral" title="Sold and held seats cannot be changed">
        They are grey on the map. The map changes by itself when people book.
      </Notice>
    </>
  );
}
