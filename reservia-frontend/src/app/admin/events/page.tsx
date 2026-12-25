import {
  Armchair,
  Eye,
  LayoutGrid,
  Pencil,
  Search,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { eventTypes } from "@/components/events/event-types";
import { TypeChips } from "@/components/events/type-chips";
import { TypeMark } from "@/components/events/type-mark";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { ChipLink } from "@/components/ui/chip-link";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { TextField } from "@/components/ui/text-field";
import { getSoldOfAll } from "@/lib/admin-stats";
import type { EventRow, EventType } from "@/lib/api/types";
import { formatDate, formatTime } from "@/lib/format";
import {
  firstOf,
  linkWith,
  readPage,
  saleState,
  views,
  type View,
} from "@/lib/own-event-views";
import { getAllEvents } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type AllEventsPageProps = PageProps<"/admin/events">;

export const metadata: Metadata = { title: "All events" };

const path = "/admin/events";

const heads = [
  { name: "Event" },
  { name: "Organizer" },
  { name: "Date" },
  { name: "Sold", isNumber: true },
  { name: "State" },
  { name: "Actions", isHidden: true },
];

function EventLine({ event, sold }: { event: EventRow; sold?: number }) {
  const { id, name, startsAt, availableSeats } = event;
  const state = saleState({ ...event, free: availableSeats });
  const actions: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "See the page", href: `/events/${id}`, icon: Eye },
    { label: "Edit", href: `${path}/${id}`, icon: Pencil },
  ];
  if (event.cancelledAt === null) {
    actions.push({ label: "Seats", href: `${path}/${id}/seats`, icon: Armchair });
  }

  return (
    <DataRow>
      <DataCell className="min-w-0 basis-full @3xl:max-w-72">
        <span className="flex items-center gap-3">
          <TypeMark type={event.type} />
          <span className="min-w-0 font-semibold break-words">{name}</span>
        </span>
        {event.cancelRequestReason && (
          <span className="mt-1.5 block text-label break-words text-ink-muted">
            Reason: {event.cancelRequestReason}
          </span>
        )}
      </DataCell>
      <DataCell className="min-w-0 basis-full text-label break-words @3xl:max-w-48">
        <span className="text-ink-muted @3xl:hidden">By </span>
        {event.organizer.name}
      </DataCell>
      <DataCell className="grow basis-1/2 text-label">
        {formatDate(startsAt)}
        <span className="block text-ink-muted">{formatTime(startsAt)}</span>
      </DataCell>
      <DataCell label="Sold" isNumber>
        {sold ?? "–"} / {event.capacity}
      </DataCell>
      <DataCell className="grow basis-1/2">
        <Badge tone={state.tone}>{state.name}</Badge>
      </DataCell>
      <DataCell>
        <span className="-my-2 -mr-3 flex justify-end @3xl:m-0">
          {actions.map(({ label, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              aria-label={`${label}: ${name}`}
              title={label}
              className={`${buttonStyles("plain", "icon")} text-ink-muted! hover:bg-surface-raised!`}
            >
              <Icon size={20} aria-hidden />
            </Link>
          ))}
        </span>
      </DataCell>
    </DataRow>
  );
}

async function EventArea({ searchParams }: AllEventsPageProps) {
  const params = await searchParams;
  const search = firstOf(params.search).slice(0, 100);
  const type = (Object.keys(eventTypes) as EventType[]).find(
    (name) => name === firstOf(params.type),
  );
  const view = (
    firstOf(params.view) in views ? firstOf(params.view) : "coming"
  ) as View;
  const shownView = view === "coming" ? undefined : view;
  const page = readPage(params.page);

  await requireRole("admin");
  const query = new URLSearchParams(views[view].query);
  query.set("limit", "10");
  query.set("page", String(page));
  if (search) query.set("search", search);
  if (type) query.set("type", type);
  if (view === "past") query.set("sort", "newest");
  const [{ events, meta }, sold] = await Promise.all([
    getAllEvents(query.toString()),
    getSoldOfAll(),
  ]);
  if (page > 1 && events.length === 0) {
    redirect(
      linkWith(path, { view: shownView, type, search, page: meta.totalPages }),
    );
  }

  return (
    <>
      <Form action={path} className="flex flex-wrap items-end gap-3">
        {type && <input type="hidden" name="type" value={type} />}
        {shownView && <input type="hidden" name="view" value={shownView} />}
        <TextField
          key={search}
          label="Event name"
          name="search"
          type="search"
          icon={Search}
          maxLength={100}
          autoComplete="off"
          defaultValue={search}
          className="flex-1 basis-56"
        />
        <Button type="submit" variant="secondary" className="h-13!">
          Search
        </Button>
      </Form>
      <TypeChips
        picked={type}
        linkTo={(picked) =>
          linkWith(path, { view: shownView, type: picked, search })
        }
      />
      <nav aria-label="Which events" className="flex flex-wrap gap-2">
        {(Object.keys(views) as View[]).map((name) => (
          <ChipLink
            key={name}
            active={name === view}
            href={linkWith(path, {
              view: name === "coming" ? undefined : name,
              type,
              search,
            })}
          >
            {views[name].name}
          </ChipLink>
        ))}
      </nav>
      {events.length > 0 ? (
        <>
          <DataTable label="All events" heads={heads}>
            {events.map((event) => (
              <EventLine
                key={event.id}
                event={event}
                sold={sold.get(event.id)}
              />
            ))}
          </DataTable>
          <Pages
            meta={meta}
            linkTo={(number) =>
              linkWith(path, { view: shownView, type, search, page: number })
            }
          />
        </>
      ) : (
        <StateTile
          tone="neutral"
          icon={LayoutGrid}
          title="No events here"
          text="Try another name, type or state."
        />
      )}
    </>
  );
}

export default function AllEventsPage(props: AllEventsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="From every organizer.">All events</PageTitle>
      <SafeArea title="We could not load the events">
        <Suspense fallback={<ListSkeleton />}>
          <EventArea {...props} />
        </Suspense>
      </SafeArea>
    </div>
  );
}
