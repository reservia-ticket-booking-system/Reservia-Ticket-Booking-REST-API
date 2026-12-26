"use client";

import { OctagonX } from "lucide-react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cancelBooking } from "@/lib/actions/booking";
import type { EventBooking } from "@/lib/api/types";
import { formatList, formatMoney } from "@/lib/format";

export function CancelForCustomer({ booking }: { booking: EventBooking }) {
  const { id, user, seatNumbers, resource, totalAmount, lastPayment } = booking;
  const isPaid =
    booking.status === "confirmed" &&
    ["bkash", "sslcommerz"].includes(lastPayment?.paymentMethod ?? "");

  return (
    <ConfirmDialog
      title={`Cancel booking ${id}?`}
      text={
        <>
          {user.name} loses {seatNumbers.length === 1 ? "seat" : "seats"}{" "}
          {formatList(seatNumbers)} for {resource.name}.
          {isPaid &&
            ` Then send ${formatMoney(totalAmount)} back. It waits under “Refund due” in Payments.`}
        </>
      }
      yes="Yes, cancel"
      no="Keep it"
      icon={OctagonX}
      action={() => cancelBooking(id)}
      trigger={
        <Button
          variant="plain"
          aria-label={`Cancel booking ${id}`}
          className="text-danger hover:bg-danger-soft"
        >
          <OctagonX size={20} aria-hidden />
          Cancel
        </Button>
      }
    />
  );
}
