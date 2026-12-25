import { Armchair, Pencil, QrCode, Ticket, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { TypeMark } from "@/components/events/type-mark";
import { buttonStyles } from "@/components/ui/button-styles";
import { DataCell, DataRow } from "@/components/ui/data-table";
import type { EventRow } from "@/lib/api/types";
import { formatDate, formatTime } from "@/lib/format";
import { hasPassed } from "@/lib/times";
import { DeleteEvent } from "./delete-event";
import { OnSaleSwitch } from "./on-sale-switch";

type OwnEventRowProps = { event: EventRow; sold: number | undefined };

export function OwnEventRow({ event, sold }: OwnEventRowProps) {
  const { id, name } = event;
  const actions: { label: string; href: string; icon: LucideIcon }[] = [
    { label: "Edit", href: `/organizer/events/${id}`, icon: Pencil },
    { label: "Seats", href: `/organizer/events/${id}/seats`, icon: Armchair },
    { label: "Bookings", href: `/organizer/bookings?event=${id}`, icon: Ticket },
  ];
  if (!hasPassed(event.endsAt)) {
    const href = `/organizer/scan?event=${id}`;
    actions.push({ label: "Scan tickets", href, icon: QrCode });
  }

  return (
    <DataRow>
      <DataCell className="min-w-0 flex-1 basis-44">
        <div className="flex items-center gap-3">
          <TypeMark type={event.type} />
          <span className="min-w-0 font-semibold break-words">{name}</span>
        </div>
      </DataCell>
      <DataCell className="text-label">
        {formatDate(event.startsAt)}
        <span className="block text-ink-muted">
          {formatTime(event.startsAt)}
        </span>
      </DataCell>
      <DataCell label="Sold" isNumber className="basis-[calc(50%-0.5rem)]">
        {sold ?? "–"} / {event.capacity}
      </DataCell>
      <DataCell label="Free" isNumber>
        {event.availableSeats}
      </DataCell>
      <DataCell className="basis-full @3xl:w-20">
        <div className="flex items-center gap-3">
          <OnSaleSwitch eventId={id} name={name} isOnSale={event.isAvailable} />
          <span aria-hidden className="text-label @3xl:hidden">
            {event.isAvailable ? "On sale" : "Not on sale"}
          </span>
        </div>
      </DataCell>
      <DataCell className="basis-full @3xl:w-68">
        <div className="-ml-3 flex @3xl:ml-0 @3xl:justify-end">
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
          <DeleteEvent eventId={id} name={name} />
        </div>
      </DataCell>
    </DataRow>
  );
}
