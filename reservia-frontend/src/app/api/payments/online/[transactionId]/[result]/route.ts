import { ApiError, callApi } from "@/lib/api/client";
import { visitorIp } from "@/lib/session";

const longestWait = 25_000;

const notPaid: Record<string, string> = {
  success: "checking",
  fail: "failed",
  cancel: "stopped",
};

type ReturnContext =
  RouteContext<"/api/payments/online/[transactionId]/[result]">;

function goTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "no-store" },
  });
}

async function checkPayment(transactionId: string, validationId: unknown) {
  const isUsable =
    typeof validationId === "string" && /^[\w-]{1,60}$/.test(validationId);
  const { data } = await callApi<{ bookingId: number; isPaid: boolean }>(
    "/payments/online/check",
    {
      method: "POST",
      body: { transactionId, ...(isUsable ? { validationId } : {}) },
      visitorIp: await visitorIp(),
      longestWait,
    },
  );
  return data;
}

export async function POST(request: Request, { params }: ReturnContext) {
  const { transactionId, result } = await params;
  const isMessage = result === "ipn";
  if (!isMessage && !notPaid[result])
    return new Response(null, { status: 404 });

  const form = await request.formData().catch(() => null);
  try {
    const { bookingId, isPaid } = await checkPayment(
      transactionId,
      form?.get("val_id"),
    );
    if (isMessage) return new Response("OK");
    return goTo(
      isPaid
        ? `/bookings/${bookingId}/result`
        : `/bookings/${bookingId}/pay?online=${notPaid[result]}`,
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return isMessage
      ? new Response(null, { status: error.status })
      : goTo("/bookings");
  }
}
