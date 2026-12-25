import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EventSkeletons } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { buttonStyles } from "@/components/ui/button-styles";
import { findEvents } from "@/lib/events";
import { EventGrid } from "./event-grid";

type EventShelfProps = {
  title: string;
  query: string;
  seeAll: string;
  empty: string;
};

async function ShelfEvents({
  query,
  empty,
}: Pick<EventShelfProps, "query" | "empty">) {
  await connection();
  const { events } = await findEvents(query);

  return events.length > 0 ? (
    <EventGrid events={events} />
  ) : (
    <p className="text-ink-muted">{empty}</p>
  );
}

export function EventShelf({ title, query, seeAll, empty }: EventShelfProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-section font-semibold">{title}</h2>
        <Link
          href={seeAll}
          aria-label={`See all: ${title}`}
          className={`${buttonStyles("plain")} -mr-5`}
        >
          See all
          <ArrowRight size={20} aria-hidden />
        </Link>
      </div>
      <SafeArea title="We could not load the events">
        <Suspense fallback={<EventSkeletons count={3} />}>
          <ShelfEvents query={query} empty={empty} />
        </Suspense>
      </SafeArea>
    </section>
  );
}
