"use client";

import { OctagonX, Pencil } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { rejectPayment } from "@/lib/actions/payments";
import type { ShownPayment } from "@/lib/payments";
import { rules } from "@/lib/rules";

type RejectPaymentProps = {
  payment: ShownPayment;
  onDone: (text: string) => void;
};

export function RejectPayment({ payment, onDone }: RejectPaymentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await rejectPayment(payment.id, form);
      if (answer.saved) {
        setIsOpen(false);
        onDone(answer.saved);
      }
      return answer;
    },
  );

  return (
    <Dialog
      tone="danger"
      title="Reject this payment?"
      description={`${payment.amount} from ${payment.sender}, ${payment.transactionId}. The customer gets a mail.`}
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="danger-outline">
          <OctagonX size={20} aria-hidden />
          Reject
        </Button>
      }
    >
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex w-full flex-col gap-4"
      >
        <TextField
          label="Reason, the customer reads this"
          name="reason"
          icon={Pencil}
          maxLength={rules.reasonLetters}
          autoComplete="off"
          defaultValue={
            state.values?.reason ??
            (payment.isOnline
              ? "We could not accept this payment."
              : "No payment with this transaction ID.")
          }
          error={state.fields?.reason}
        />
        {payment.isOnline ? (
          <p className="text-label text-ink-muted">
            <input type="hidden" name="moneyReceived" value="true" />
            The money is at SSLCommerz. The seats are free again and the payment
            waits for a refund.
          </p>
        ) : (
          <div>
            <Switch
              label="The money did come"
              name="moneyReceived"
              value="true"
              defaultChecked={state.values?.moneyReceived === "true"}
              aria-describedby={`money-${payment.id}`}
            />
            <p
              id={`money-${payment.id}`}
              className="text-label text-ink-muted"
            >
              Switch it on when the money came but the booking cannot be kept.
              The seats are free again and the payment waits for a refund.
            </p>
          </div>
        )}
        <FormError error={state.error} />
        <div className="flex flex-wrap gap-3">
          <DialogClose>
            <Button variant="secondary">Not yet</Button>
          </DialogClose>
          <Button type="submit" variant="danger" loading={isPending}>
            <OctagonX size={20} aria-hidden />
            Reject payment
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
