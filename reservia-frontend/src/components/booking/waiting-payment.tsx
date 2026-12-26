import { Smartphone } from "lucide-react";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";
import { RefreshingTimer } from "@/components/ui/refreshing-timer";
import { toneIcons } from "@/components/ui/tone";
import { getMyBookings } from "@/lib/bookings";
import { formatMoney } from "@/lib/format";

export async function WaitingPayment() {
  const { bookings } = await getMyBookings("status=pending&limit=1");
  const booking = bookings[0];
  if (!booking || booking.remainingSeconds === null) return null;

  const Icon = toneIcons.warning;
  const count = booking.seatNumbers.length;

  return (
    <section
      aria-label="Waiting for your payment"
      className="flex flex-col items-start gap-4 rounded-card border-2 border-warning bg-surface p-6 xl:w-88"
    >
      <Icon size={40} aria-hidden className="text-warning" />
      <h2 className="text-card font-semibold">Pay for {booking.resource.name}</h2>
      <p className="text-label text-ink-muted">
        {count} {count === 1 ? "seat" : "seats"} ·{" "}
        {formatMoney(booking.totalAmount)}. Free for everybody again when the
        time ends.
      </p>
      <RefreshingTimer
        key={booking.expiresAt}
        seconds={booking.remainingSeconds}
      />
      <Link
        href={`/bookings/${booking.id}/pay`}
        className={`${buttonStyles()} w-full`}
      >
        <Smartphone size={20} aria-hidden />
        Pay now
      </Link>
    </section>
  );
}
