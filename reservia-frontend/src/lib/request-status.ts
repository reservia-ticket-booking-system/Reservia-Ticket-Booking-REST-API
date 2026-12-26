import type { Tone } from "@/components/ui/tone";
import type { RequestStatus } from "./api/types";

export const requestStatuses: Record<
  RequestStatus,
  { tone: Tone; name: string }
> = {
  pending: { tone: "warning", name: "Waiting" },
  approved: { tone: "success", name: "Approved" },
  rejected: { tone: "danger", name: "Rejected" },
};
