import type { NextRequest } from "next/server";
import { apiUrl } from "@/lib/api/client";

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/events/[id]/live">,
) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return new Response(null, { status: 404 });

  const visitorIp = request.headers.get("x-forwarded-for");
  const stream = await fetch(`${apiUrl}/resources/${id}/seat-map/live`, {
    headers: visitorIp ? { "X-Forwarded-For": visitorIp } : {},
    signal: request.signal,
    cache: "no-store",
  }).catch(() => null);

  if (!stream?.ok) {
    return new Response(null, { status: stream?.status ?? 503 });
  }
  return new Response(stream.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
