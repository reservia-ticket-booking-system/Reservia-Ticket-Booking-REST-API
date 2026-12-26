import type { EventType } from "@/lib/api/types";
import { eventTypes } from "./event-types";

type TypeMarkProps = { type: EventType; size?: "small" | "large" };

export function TypeMark({ type, size = "small" }: TypeMarkProps) {
  const { icon: Icon, color } = eventTypes[type];
  const isLarge = size === "large";

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full text-white ${color} ${isLarge ? "size-12" : "size-7"}`}
    >
      <Icon size={isLarge ? 24 : 16} />
    </span>
  );
}
