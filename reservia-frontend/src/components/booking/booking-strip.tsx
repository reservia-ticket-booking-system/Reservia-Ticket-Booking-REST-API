import { TypeMark } from "@/components/events/type-mark";
import { Card } from "@/components/ui/card";
import type { Booking } from "@/lib/api/types";
import { formatDateTime, formatMoney } from "@/lib/format";

export function BookingStrip({ booking }: { booking: Booking }) {
  const { resource, seatNumbers, totalAmount } = booking;

  return (
    <Card className="flex items-center gap-4">
      <TypeMark type={resource.type} size="large" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{resource.name}</p>
        <p className="text-label text-ink-muted">
          {formatDateTime(resource.startsAt)} · {seatNumbers.join(", ")}
        </p>
      </div>
      <p className="font-semibold whitespace-nowrap">
        {formatMoney(totalAmount)}
      </p>
    </Card>
  );
}
