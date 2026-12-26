"use client";

import { CreditCard } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { payOnline } from "@/lib/actions/booking";
import { formatMoney } from "@/lib/format";

type PayOnlineProps = { bookingId: number; amount: number; isTest: boolean };

export function PayOnline({ bookingId, amount, isTest }: PayOnlineProps) {
  const { state, formAction, formRef } = useFormAction(() =>
    payOnline(bookingId),
  );

  return (
    <Card>
      <form ref={formRef} action={formAction} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className="text-card font-semibold">Pay online</h2>
          <p className="text-ink-muted">
            By card, bKash, Nagad or bank, on the safe page of SSLCommerz. Your
            tickets are ready right after it.
          </p>
        </div>
        {isTest && (
          <Notice tone="warning" title="Test mode">
            No real money is taken. Do not use a real card.
          </Notice>
        )}
        <FormError error={state.error} />
        <SubmitButton size="large" className="w-full">
          <CreditCard size={20} aria-hidden />
          Pay {formatMoney(amount)} online
        </SubmitButton>
      </form>
    </Card>
  );
}
