import { eventTypes } from "@/components/events/event-types";
import type { EventBrief } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import styles from "./event-motion.module.css";
import { Stamp } from "./stamp";

type TornTicketProps = {
  event: Pick<EventBrief, "name" | "type" | "startsAt">;
  state: "whole" | "asked" | "torn";
};

function Piece({
  event,
  side,
}: {
  event: TornTicketProps["event"];
  side: string;
}) {
  const { icon: Icon, color } = eventTypes[event.type];

  return (
    <span className={`${styles.piece} ${side}`}>
      <span
        className={`absolute inset-0 flex flex-col justify-end gap-1 overflow-hidden rounded-card p-4 text-left text-white ${color}`}
      >
        <span className="absolute inset-0 bg-linear-to-t from-black/55 to-black/15" />
        <Icon
          size={96}
          className="absolute -top-2 -right-3 rotate-12 text-white/35"
        />
        <span className="relative line-clamp-2 font-display text-lg leading-6 font-bold break-words">
          {event.name}
        </span>
        <span className="relative text-xs font-semibold">
          {formatDateTime(event.startsAt)}
        </span>
      </span>
    </span>
  );
}

export function TornTicket({ event, state }: TornTicketProps) {
  return (
    <span
      aria-hidden
      className="relative mx-auto block w-fit px-6 py-3 perspective-[900px]"
    >
      <span
        className={`relative block h-32 w-60 ${styles.whole} ${state === "torn" ? styles.torn : ""}`}
      >
        <Piece event={event} side={styles.left} />
        <Piece event={event} side={styles.right} />
      </span>
      {state !== "whole" && (
        <span className="absolute inset-0 grid place-items-center">
          <Stamp tone={state === "torn" ? "danger" : "warning"}>
            {state === "torn" ? "Cancelled" : "Asked"}
          </Stamp>
        </span>
      )}
    </span>
  );
}
