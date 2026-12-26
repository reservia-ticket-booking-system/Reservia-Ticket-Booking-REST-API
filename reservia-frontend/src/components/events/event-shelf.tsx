import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Slideshow } from "@/components/slideshow/slideshow";
import { EventSkeletons } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { buttonStyles } from "@/components/ui/button-styles";
import { findEvents } from "@/lib/events";
import { EventCard } from "./event-card";
import { EventGrid } from "./event-grid";

type EventShelfProps = {
  title: string;
  query: string;
  seeAll: string;
  empty: string;
  slides?: "still" | "moving";
};

const fewestSlides = 3;

async function ShelfEvents({
  title,
  query,
  empty,
  slides,
}: Omit<EventShelfProps, "seeAll">) {
  await connection();
  const { events } = await findEvents(query);

  if (slides && events.length >= fewestSlides) {
    return (
      <Slideshow
        label={title}
        playsItself={slides === "moving"}
        slides={events.map((event) => ({
          id: event.id,
          name: event.name,
          card: <EventCard event={event} hasPicture />,
        }))}
      />
    );
  }

  return events.length > 0 ? (
    <EventGrid events={events} hasPictures={Boolean(slides)} />
  ) : (
    <p className="text-ink-muted">{empty}</p>
  );
}

export function EventShelf({ seeAll, ...shelf }: EventShelfProps) {
  const { title } = shelf;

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
          <ShelfEvents {...shelf} />
        </Suspense>
      </SafeArea>
    </section>
  );
}
