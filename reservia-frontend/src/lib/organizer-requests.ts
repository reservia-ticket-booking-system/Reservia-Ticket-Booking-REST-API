import "server-only";
import type { OrganizerRequest } from "./api/types";
import { formatMoment } from "./format";
import { callAsUser } from "./session";

export async function getOrganizerRequests(query: string) {
  const { data, meta } = await callAsUser<OrganizerRequest[]>(
    `/organizer-requests?${query}`,
  );
  const requests = data.map((request) => ({
    id: request.id,
    status: request.status,
    organizationName: request.organizationName,
    phoneNumber: request.phoneNumber,
    description: request.description,
    rejectReason: request.rejectReason,
    email: request.email,
    sentAt: formatMoment(request.createdAt),
    decidedBy: request.decidedBy?.name ?? null,
  }));
  return { requests, meta };
}

export type ShownRequest = Awaited<
  ReturnType<typeof getOrganizerRequests>
>["requests"][number];

export async function countWaitingOrganizers() {
  const { meta } = await callAsUser<OrganizerRequest[]>(
    "/organizer-requests?status=pending&limit=1",
  );
  return meta.total;
}
