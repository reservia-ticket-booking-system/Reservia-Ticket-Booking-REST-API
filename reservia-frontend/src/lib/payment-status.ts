import type { Tone } from "@/components/ui/tone";
import type { PaymentMethod, PaymentStatus } from "./api/types";

export const paymentStatuses: Record<
  PaymentStatus,
  { tone: Tone; name: string }
> = {
  pending: { tone: "warning", name: "In review" },
  completed: { tone: "success", name: "Paid" },
  rejected: { tone: "danger", name: "Rejected" },
  refund_due: { tone: "warning", name: "Refund due" },
  refunded: { tone: "neutral", name: "Refunded" },
  failed: { tone: "danger", name: "Failed" },
};

export const paymentMethods: Record<PaymentMethod, string> = {
  bkash: "bKash",
  sslcommerz: "SSLCommerz",
  card: "Test card",
  cash: "Test cash",
  mobile: "Test mobile",
};
