import type { EventRow } from "@/lib/api/types";
import { EventCard } from "./event-card";

type EventGridProps = { events: EventRow[]; hasPictures?: boolean };

export function EventGrid({ events, hasPictures }: EventGridProps) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id} className="rise-3d">
          <EventCard event={event} hasPicture={hasPictures} />
        </li>
      ))}
    </ul>
  );
}
