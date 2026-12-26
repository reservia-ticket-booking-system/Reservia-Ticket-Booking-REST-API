import { CalendarClock } from "lucide-react";
import type { ReactNode } from "react";
import { DateLeaf } from "@/components/motion/date-leaf";
import { Badge } from "@/components/ui/badge";
import type { EventBrief } from "@/lib/api/types";
import { formatDayAndYear, formatLongDate, formatTime } from "@/lib/format";

type EventNewsProps = {
  event: Pick<
    EventBrief,
    "startsAt" | "postponedAt" | "cancelledAt" | "cancelReason"
  >;
  children: ReactNode;
};

export function NewDateBadge() {
  return (
    <Badge tone="brand" icon={CalendarClock}>
      New date
    </Badge>
  );
}

export function EventNews({ event, children }: EventNewsProps) {
  const { startsAt, postponedAt, cancelledAt, cancelReason } = event;
  if (!cancelledAt && !postponedAt) return null;

  return (
    <section
      aria-label={cancelledAt ? "Event cancelled" : "New date"}
      className={`flex flex-wrap items-center gap-x-7 gap-y-5 rounded-card p-5 md:px-7 ${cancelledAt ? "bg-danger-soft" : "bg-brand-soft"}`}
    >
      <DateLeaf iso={startsAt} tone={cancelledAt ? "danger" : "brand"} />
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
        <h2 className="text-section font-semibold">
          {cancelledAt
            ? "This event is cancelled"
            : `New date: ${formatLongDate(startsAt)}, ${formatTime(startsAt)}`}
        </h2>
        {cancelledAt && cancelReason && (
          <p className="font-semibold break-words">“{cancelReason}”</p>
        )}
        {!cancelledAt && postponedAt && (
          <p className="font-semibold">
            The organizer moved it on {formatDayAndYear(postponedAt)}.
          </p>
        )}
        <p className="max-w-prose text-label">{children}</p>
      </div>
    </section>
  );
}
