import { callApi, isApiError } from "@/lib/api/client";
import type { TicketKey } from "@/lib/api/types";
import { problemOf } from "@/lib/form-state";
import { getSession, visitorIp } from "@/lib/session";

function answer(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/tickets/[id]/code">,
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return answer({ code: "UNAUTHORIZED" }, 401);
  if (!/^\d{1,9}$/.test(id)) return answer({ code: "NOT_FOUND" }, 404);

  try {
    const { data } = await callApi<TicketKey>(`/tickets/${id}/code-key`, {
      token: session.token,
      visitorIp: await visitorIp(),
    });
    return answer(data, 200);
  } catch (error) {
    if (!isApiError(error)) throw error;
    const { code } = problemOf(error);
    return answer({ code }, isApiError(error, "SESSION_ENDED") ? 401 : 409);
  }
}
