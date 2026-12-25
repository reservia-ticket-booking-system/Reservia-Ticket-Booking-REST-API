"use client";

import { Ticket } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Card } from "@/components/ui/card";
import { takeFreeSeats } from "@/lib/actions/booking";

export function FreeForm({ bookingId }: { bookingId: number }) {
  const { state, formAction, formRef } = useFormAction(() =>
    takeFreeSeats(bookingId),
  );

  return (
    <Card>
      <form
        ref={formRef}
        action={formAction}
        className="flex flex-col items-start gap-5"
      >
        <p className="text-ink-muted">
          This event is free. Take the tickets before the time is over.
        </p>
        <FormError error={state.error} />
        <SubmitButton size="large">
          <Ticket size={20} aria-hidden />
          Get the tickets
        </SubmitButton>
      </form>
    </Card>
  );
}
