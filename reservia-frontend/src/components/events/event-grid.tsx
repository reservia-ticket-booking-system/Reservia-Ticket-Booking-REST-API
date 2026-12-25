import type { EventRow } from "@/lib/api/types";
import { EventCard } from "./event-card";

export function EventGrid({ events }: { events: EventRow[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id} className="rise-3d">
          <EventCard event={event} />
        </li>
      ))}
    </ul>
  );
}
