"use client";

import { OctagonX } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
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
  const { state, formAction, formRef } = useFormAction(() =>
    cancelBooking(bookingId),
  );
  const isOne = seatNumbers.length === 1;

  return (
    <Dialog
      tone="danger"
      title="Cancel this booking?"
      description={
        <>
          {isOne ? "Seat" : "Seats"} {formatList(seatNumbers)}{" "}
          {isOne ? "is" : "are"} free for everybody again.
          {refund > 0 &&
            ` We send ${formatMoney(refund)} back to the bKash number you paid from.`}
        </>
      }
      trigger={
        <Button variant="danger-outline">
          <OctagonX size={20} aria-hidden />
          Cancel booking
        </Button>
      }
    >
      <FormError error={state.error} />
      <DialogClose>
        <Button variant="secondary">Keep my seats</Button>
      </DialogClose>
      <form ref={formRef} action={formAction}>
        <SubmitButton variant="danger">
          <OctagonX size={20} aria-hidden />
          Yes, cancel
        </SubmitButton>
      </form>
    </Dialog>
  );
}
