import Link from "next/link";
import { Picture } from "@/components/picture/picture";
import type { EventType } from "@/lib/api/types";
import { eventTypes } from "./event-types";

export function TypeLinks({ hasPictures = false }: { hasPictures?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
      {(Object.keys(eventTypes) as EventType[]).map((type) => {
        const { name, icon: Icon, color } = eventTypes[type];
        return (
          <li key={type} data-picture-card className="perspective-[800px]">
            <Link
              href={`/events?type=${type}`}
              className={`group relative flex h-32 flex-col justify-between overflow-hidden rounded-card p-5 text-white transition-transform duration-280 transform-3d motion-safe:hover:-translate-y-1 motion-safe:hover:rotate-x-8 motion-safe:hover:-rotate-y-8 md:h-40 ${color}`}
            >
              <span aria-hidden className="absolute inset-0 bg-black/20" />
              {hasPictures ? (
                <Picture
                  name={type}
                  className="absolute! top-1 right-0 h-[74%] w-[64%]"
                  instead={<Icon size={72} className="text-white/35" />}
                />
              ) : (
                <Icon
                  size={104}
                  aria-hidden
                  className="absolute -right-4 -bottom-4 text-white/35 transition-transform duration-280 motion-safe:group-hover:-translate-x-2 motion-safe:group-hover:-rotate-12"
                />
              )}
              <span
                aria-hidden
                className="relative grid size-10 place-items-center rounded-full bg-black/25"
              >
                <Icon size={20} />
              </span>
              <span className="relative text-xl font-bold">{name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
