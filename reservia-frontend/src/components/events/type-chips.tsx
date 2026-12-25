import { ChipLink } from "@/components/ui/chip-link";
import type { EventType } from "@/lib/api/types";
import { eventTypes } from "./event-types";
import { TypeMark } from "./type-mark";

type TypeChipsProps = {
  picked: EventType | "" | undefined;
  linkTo: (type: EventType | "") => string;
};

export function TypeChips({ picked, linkTo }: TypeChipsProps) {
  return (
    <nav aria-label="Event types" className="flex flex-wrap gap-2">
      {(Object.keys(eventTypes) as EventType[]).map((type) => {
        const active = type === picked;
        return (
          <ChipLink key={type} active={active} href={linkTo(active ? "" : type)}>
            <span className="-ml-2">
              <TypeMark type={type} />
            </span>
            {eventTypes[type].name}
          </ChipLink>
        );
      })}
    </nav>
  );
}
