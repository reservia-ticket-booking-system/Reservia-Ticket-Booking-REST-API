import { Search } from "lucide-react";
import Link from "next/link";
import { SeatField } from "../seat-field";
import { SeaStage } from "./sea-stage";

export function LastCall() {
  return (
    <SeaStage picture={<SeatField />}>
      <div className="flex flex-col items-start gap-8">
        <h2 className="font-display text-headline font-bold tracking-tight xl:text-[5.5rem] xl:leading-none">
          Your seat is <br />
          still free.
        </h2>
        <Link
          href="/events"
          className="pointer-events-auto inline-flex h-14 items-center gap-2 rounded-control bg-surface px-6 text-button font-semibold text-ink transition duration-150 hover:bg-surface-raised active:scale-98"
        >
          <Search size={20} aria-hidden />
          Find an event
        </Link>
      </div>
    </SeaStage>
  );
}
