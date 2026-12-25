import { LayoutGrid, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OwnEventRow } from "@/components/organizer/event-row";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { DataTable } from "@/components/ui/data-table";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { TextField } from "@/components/ui/text-field";
import {
  firstOf,
  linkWith,
  readPage,
  views,
  type View,
} from "@/lib/own-event-views";
import { getMyEvents, getSoldTickets } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type MyEventsPageProps = PageProps<"/organizer/events">;

export const metadata: Metadata = { title: "My events" };

const path = "/organizer/events";

const heads = [
  { name: "Event" },
  { name: "Date" },
  { name: "Sold", isNumber: true },
  { name: "Free", isNumber: true },
  { name: "On sale" },
  { name: "Actions", isHidden: true },
];

async function EventList({ searchParams }: MyEventsPageProps) {
  const params = await searchParams;
  const search = firstOf(params.search).slice(0, 100);
  const view = (
    firstOf(params.view) in views ? firstOf(params.view) : "coming"
  ) as View;
  const page = readPage(params.page);

  await requireRole("organizer");
  const query = new URLSearchParams(views[view].query);
  query.set("limit", "10");
  query.set("page", String(page));
  if (search) query.set("search", search);
  if (view === "past") query.set("sort", "newest");
  const [{ events, meta }, sold] = await Promise.all([
    getMyEvents(query.toString()),
    getSoldTickets(),
  ]);
  if (page > 1 && events.length === 0) {
    redirect(linkWith(path, { view, search, page: meta.totalPages }));
  }

  return (
    <>
      <Form
        key={`${view} ${search}`}
        action={path}
        className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
      >
        <TextField
          label="Event name"
          name="search"
          type="search"
          icon={Search}
          maxLength={100}
          defaultValue={search}
        />
        {view !== "coming" && <input type="hidden" name="view" value={view} />}
        <button
          type="submit"
          className={`${buttonStyles("secondary")} h-13!`}
        >
          Search
        </button>
      </Form>
      <nav aria-label="Which events" className="flex flex-wrap gap-2">
        {(Object.keys(views) as View[]).map((name) => (
          <ChipLink
            key={name}
            active={name === view}
            href={linkWith(path, {
              view: name === "coming" ? undefined : name,
              search,
            })}
          >
            {views[name].name}
          </ChipLink>
        ))}
      </nav>
      {events.length > 0 ? (
        <>
          <DataTable label="My events" heads={heads}>
            {events.map((event) => (
              <OwnEventRow
                key={event.id}
                event={event}
                sold={sold.get(event.id)}
              />
            ))}
          </DataTable>
          <Pages
            meta={meta}
            linkTo={(number) => linkWith(path, { view, search, page: number })}
          />
        </>
      ) : (
        <StateTile
          tone="brand"
          icon={LayoutGrid}
          title={search ? "Nothing found" : "No events here"}
          text={
            search
              ? "Try another name."
              : "Make an event. The seats are ready at once."
          }
        >
          <Link href="/organizer/events/new" className={buttonStyles()}>
            <Plus size={20} aria-hidden />
            New event
          </Link>
        </StateTile>
      )}
    </>
  );
}

export default function MyEventsPage(props: MyEventsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        action={
          <Link href="/organizer/events/new" className={buttonStyles()}>
            <Plus size={20} aria-hidden />
            New event
          </Link>
        }
      >
        My events
      </PageTitle>
      <Suspense fallback={<ListSkeleton />}>
        <EventList {...props} />
      </Suspense>
    </div>
  );
}
