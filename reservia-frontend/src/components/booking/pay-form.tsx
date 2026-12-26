"use client";

import { KeyRound, Send, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { TextField } from "@/components/ui/text-field";
import { sendPayment } from "@/lib/actions/booking";
import { formatMoney } from "@/lib/format";

function PayStep({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-4">
      <span
        aria-hidden
        className="grid size-10 place-items-center rounded-full bg-brand font-semibold text-on-brand"
      >
        {number}
      </span>
      <h2 className="self-center text-card font-semibold">{title}</h2>
      <div className="col-span-full flex flex-col gap-3 sm:col-start-2">
        {children}
      </div>
    </li>
  );
}

function CopyRow({
  label,
  shown,
  text,
}: {
  label: string;
  shown: string;
  text: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-control bg-surface-raised p-3 pl-4">
      <div className="min-w-0">
        <p className="text-label text-ink-muted">{label}</p>
        <p className="font-mono text-lg font-semibold">{shown}</p>
      </div>
      <CopyButton text={text} label={label.toLowerCase()} />
    </div>
  );
}

type PayFormProps = {
  bookingId: number;
  number: string;
  amount: number;
  reviewHours: number;
  isLate: boolean;
};

export function PayForm({
  bookingId,
  number,
  amount,
  reviewHours,
  isLate,
}: PayFormProps) {
  const { state, formAction, formRef } = useFormAction(
    sendPayment.bind(null, bookingId),
  );
  const firstStep = isLate ? 0 : 1;

  return (
    <Card>
      <form ref={formRef} action={formAction} noValidate>
        <ol className="flex flex-col gap-8">
          {!isLate && (
            <PayStep number={1} title="Open bKash and choose Send Money">
              <CopyRow label="bKash number" shown={number} text={number} />
              <CopyRow
                label="Exact amount"
                shown={formatMoney(amount)}
                text={String(amount)}
              />
            </PayStep>
          )}
          <PayStep number={firstStep + 1} title="Type what bKash shows you">
            <TextField
              label="Transaction ID"
              name="transactionId"
              icon={KeyRound}
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              hint="It is in the bKash message, like DAB8K2X9QM."
              defaultValue={state.values?.transactionId}
              error={state.fields?.transactionId}
            />
            <TextField
              label="Number you paid from"
              name="senderNumber"
              type="tel"
              icon={Smartphone}
              required
              autoComplete="tel"
              maxLength={14}
              placeholder="01XXXXXXXXX"
              defaultValue={state.values?.senderNumber}
              error={state.fields?.senderNumber}
            />
          </PayStep>
          <PayStep number={firstStep + 2} title="Send it to us">
            <FormError error={state.error} />
            <SubmitButton size="large" className="w-full">
              <Send size={20} aria-hidden />I have paid
            </SubmitButton>
            <p className="text-label text-ink-muted">
              We check it within {reviewHours} hours.
              {!isLate && " Your seats stay yours the whole time."}
            </p>
          </PayStep>
        </ol>
      </form>
    </Card>
  );
}
