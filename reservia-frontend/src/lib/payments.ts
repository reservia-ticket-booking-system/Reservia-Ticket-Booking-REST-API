import "server-only";
import type { PaymentRow, PaymentStatus } from "./api/types";
import { formatMoment, formatMoney } from "./format";
import { paymentMethods } from "./payment-status";
import { callAsUser } from "./session";

export async function getPayments(query: string) {
  const { data, meta } = await callAsUser<PaymentRow[]>(`/payments?${query}`);
  const payments = data.map((payment) => ({
    id: payment.id,
    status: payment.status,
    isBkash: payment.paymentMethod === "bkash",
    amount: formatMoney(payment.amount),
    transactionId: payment.transactionId ?? "No transaction ID",
    sender: payment.senderNumber ?? paymentMethods[payment.paymentMethod],
    customer: payment.booking.user.name,
    bookingId: payment.booking.id,
    eventName: payment.booking.resource.name,
    sentAt: formatMoment(payment.createdAt),
    note: payment.note,
  }));
  return { payments, meta };
}

export type ShownPayment = Awaited<
  ReturnType<typeof getPayments>
>["payments"][number];

export async function countPayments(status: PaymentStatus) {
  const { meta } = await callAsUser<PaymentRow[]>(
    `/payments?status=${status}&limit=1`,
  );
  return meta.total;
}
