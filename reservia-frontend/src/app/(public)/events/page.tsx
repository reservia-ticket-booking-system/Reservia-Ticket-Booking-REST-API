import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EventGrid } from "@/components/events/event-grid";
import { eventTypes } from "@/components/events/event-types";
import { FilterForm } from "@/components/events/filter-form";
import { TypeMark } from "@/components/events/type-mark";
import { EventSkeletons } from "@/components/states/event-skeletons";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { Notice } from "@/components/ui/notice";
import { Pages } from "@/components/ui/pages";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventType } from "@/lib/api/types";
import {
  apiQuery,
  filterLink,
  filterProblem,
  readFilters,
  type EventFilters,
} from "@/lib/event-filters";
import { findEvents, getPlaces } from "@/lib/events";

export const metadata: Metadata = {
  title: "Explore events",
  description: "Concerts, movies, buses and seminars with seats you can pick.",
};

async function Filters({
  searchParams,
}: Pick<PageProps<"/events">, "searchParams">) {
  const filters = readFilters(await searchParams);
  const places = await getPlaces();
  const cities = [...new Set(places.map((place) => place.city))].sort();

  return (
    <>
      <FilterForm key={filterLink(filters)} filters={filters} cities={cities} />
      <nav aria-label="Event types" className="flex flex-wrap gap-2">
        {(Object.keys(eventTypes) as EventType[]).map((type) => {
          const active = filters.type === type;
          return (
            <ChipLink
              key={type}
              active={active}
              href={filterLink(filters, { type: active ? "" : type })}
            >
              <span className="-ml-2">
                <TypeMark type={type} />
              </span>
              {eventTypes[type].name}
            </ChipLink>
          );
        })}
      </nav>
    </>
  );
}

async function EventResults({ filters }: { filters: EventFilters }) {
  const { events, meta } = await findEvents(apiQuery(filters));

  if (events.length === 0) {
    return (
      <StateTile
        tone="brand"
        icon={Search}
        title="Nothing found"
        text="Try another name, city or date."
      >
        <Link href="/events" className={buttonStyles("secondary")}>
          Clear filters
        </Link>
      </StateTile>
    );
  }

  return (
    <>
      <div role="status">
        <h2 className="text-ink-muted">
          {meta.total} {meta.total === 1 ? "event" : "events"} found
        </h2>
      </div>
      <EventGrid events={events} />
      <Pages meta={meta} linkTo={(page) => filterLink(filters, { page })} />
    </>
  );
}

async function Results({
  searchParams,
}: Pick<PageProps<"/events">, "searchParams">) {
  const filters = readFilters(await searchParams);
  const problem = filterProblem(filters);
  if (problem) return <Notice tone="warning" title={problem} urgent />;

  return (
    <Suspense key={filterLink(filters, { page: filters.page })} fallback={<EventSkeletons />}>
      <EventResults filters={filters} />
    </Suspense>
  );
}

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <div className="page-width flex flex-col gap-6 pt-10 md:pt-14">
      <h1 className="font-display text-headline font-bold tracking-tight">
        Explore events
      </h1>
      <Suspense fallback={<Skeleton className="h-64 rounded-card" />}>
        <Filters searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<EventSkeletons />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
