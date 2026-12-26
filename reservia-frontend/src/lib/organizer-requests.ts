import "server-only";
import type { OrganizerRequest, OrganizerRequestRow } from "./api/types";
import { formatMoment } from "./format";
import { callAsUser } from "./session";

export async function getMyOrganizerRequest() {
  const { data } = await callAsUser<OrganizerRequest | null>(
    "/organizer-requests/me",
  );
  return data;
}

export async function getOrganizerRequests(query: string) {
  const { data, meta } = await callAsUser<OrganizerRequestRow[]>(
    `/organizer-requests?${query}`,
  );
  const requests = data.map((request) => ({
    id: request.id,
    status: request.status,
    organizationName: request.organizationName,
    phoneNumber: request.phoneNumber,
    eventType: request.eventType,
    description: request.description,
    rejectReason: request.rejectReason,
    name: request.user.name,
    email: request.user.email,
    sentAt: formatMoment(request.createdAt),
    decidedBy: request.decidedBy?.name ?? null,
  }));
  return { requests, meta };
}

export type ShownRequest = Awaited<
  ReturnType<typeof getOrganizerRequests>
>["requests"][number];

export async function countWaitingOrganizers() {
  const { meta } = await callAsUser<OrganizerRequestRow[]>(
    "/organizer-requests?status=pending&limit=1",
  );
  return meta.total;
}
