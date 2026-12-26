"use client";

import { Banknote, CircleCheck, Undo2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { confirmPayment, markSentBack } from "@/lib/actions/payments";
import type { FormState } from "@/lib/form-state";
import { paymentStatuses } from "@/lib/payment-status";
import type { ShownPayment } from "@/lib/payments";
import { RejectPayment } from "./reject-payment";

type PaymentActionsProps = {
  payment: ShownPayment;
  onDone: (text: string) => void;
};

function PaymentActions({ payment, onDone }: PaymentActionsProps) {
  const { id, amount, sender, transactionId, customer, bookingId, isOnline } =
    payment;

  async function tell(work: Promise<FormState>) {
    const answer = await work;
    if (answer.saved) onDone(answer.saved);
    return answer;
  }

  if (payment.status === "pending") {
    return (
      <div className="flex flex-wrap gap-2">
        <ConfirmDialog
          tone="success"
          title={`Did ${amount} come?`}
          text={`${isOnline ? `Look in the SSLCommerz panel for ${transactionId}.` : `Look in bKash for ${transactionId} from ${sender}.`} ${customer} gets the tickets of booking ${bookingId} at once.`}
          yes="Yes, confirm"
          no="Not yet"
          icon={CircleCheck}
          action={() => tell(confirmPayment(id))}
          trigger={
            <Button>
              <CircleCheck size={20} aria-hidden />
              Confirm
            </Button>
          }
        />
        <RejectPayment payment={payment} onDone={onDone} />
      </div>
    );
  }

  return (
    <ConfirmDialog
      tone="success"
      title={`Did you send ${amount} back?`}
      text={`${isOnline ? `Refund ${transactionId} in the SSLCommerz panel first.` : `Send it with bKash to ${sender} first.`} ${customer} paid it for booking ${bookingId}.`}
      yes="Yes, it is sent"
      no="Not yet"
      icon={Undo2}
      action={() => tell(markSentBack(id))}
      trigger={
        <Button variant="secondary">
          <Undo2 size={20} aria-hidden />
          Sent back
        </Button>
      }
    />
  );
}

export function PaymentList({ payments }: { payments: ShownPayment[] }) {
  const [done, setDone] = useState<string>();

  return (
    <>
      {done && <Notice tone="success" title={done} />}
      {payments.length > 0 ? (
        <ul
          aria-label="Payments"
          className="overflow-hidden rounded-card bg-surface shadow-card"
        >
          {payments.map((payment) => {
            const { tone, name } = paymentStatuses[payment.status];
            const isOpen =
              (payment.isBkash || payment.isOnline) &&
              ["pending", "refund_due"].includes(payment.status);

            return (
              <li
                key={payment.id}
                className="flex flex-col gap-3 border-t border-line p-4 first:border-t-0 md:px-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="font-mono font-semibold break-all">
                      {payment.transactionId}
                    </p>
                    <p className="text-label break-words">
                      <span className="font-mono">{payment.sender}</span> ·{" "}
                      {payment.customer}
                    </p>
                    <p className="text-label break-words text-ink-muted">
                      Booking {payment.bookingId} · {payment.eventName} ·{" "}
                      {payment.sentAt}
                    </p>
                    {payment.note && (
                      <p className="text-label break-words text-ink-muted">
                        {payment.isOnline ? "Note" : "Reason"}: {payment.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-lg font-bold tabular-nums">
                      {payment.amount}
                    </p>
                    <Badge tone={tone}>{name}</Badge>
                  </div>
                </div>
                {isOpen && (
                  <PaymentActions payment={payment} onDone={setDone} />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <StateTile
          tone="neutral"
          icon={Banknote}
          title="No payments here"
          text="Try another state or search for another ID."
        />
      )}
    </>
  );
}
