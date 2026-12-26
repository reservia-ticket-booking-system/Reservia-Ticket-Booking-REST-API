import { TypeMark } from "@/components/events/type-mark";
import { Card } from "@/components/ui/card";
import type { Booking } from "@/lib/api/types";
import { formatDateTime, formatMoney } from "@/lib/format";

export function BookingSummary({ booking }: { booking: Booking }) {
  const { resource, seatNumbers, totalAmount } = booking;
  const count = seatNumbers.length;

  return (
    <Card className="flex flex-col gap-4 lg:sticky lg:top-28">
      <h2 className="text-card font-semibold">Your booking</h2>
      <div className="flex items-center gap-3">
        <TypeMark type={resource.type} size="large" />
        <div className="min-w-0">
          <p className="font-semibold break-words">{resource.name}</p>
          <p className="text-label text-ink-muted">
            {formatDateTime(resource.startsAt)}
          </p>
        </div>
      </div>
      <dl className="flex flex-col gap-3 text-label">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Seats</dt>
          <dd className="text-right font-mono font-semibold">
            {seatNumbers.join(", ")}
          </dd>
        </div>
        {count > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">
              {count} × {formatMoney(totalAmount / count)}
            </dt>
            <dd>{formatMoney(totalAmount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-2xl font-bold">
            {formatMoney(totalAmount)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
