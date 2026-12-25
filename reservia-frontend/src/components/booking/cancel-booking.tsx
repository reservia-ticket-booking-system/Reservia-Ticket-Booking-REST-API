"use client";

import { OctagonX } from "lucide-react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cancelBooking } from "@/lib/actions/booking";
import { formatList, formatMoney } from "@/lib/format";

type CancelBookingProps = {
  bookingId: number;
  seatNumbers: string[];
  refund: number;
};

export function CancelBooking({
  bookingId,
  seatNumbers,
  refund,
}: CancelBookingProps) {
  const isOne = seatNumbers.length === 1;

  return (
    <ConfirmDialog
      title="Cancel this booking?"
      text={
        <>
          {isOne ? "Seat" : "Seats"} {formatList(seatNumbers)}{" "}
          {isOne ? "is" : "are"} free for everybody again.
          {refund > 0 &&
            ` We send ${formatMoney(refund)} back to the bKash number you paid from.`}
        </>
      }
      yes="Yes, cancel"
      no="Keep my seats"
      icon={OctagonX}
      action={() => cancelBooking(bookingId)}
      trigger={
        <Button variant="danger-outline">
          <OctagonX size={20} aria-hidden />
          Cancel booking
        </Button>
      }
    />
  );
}
