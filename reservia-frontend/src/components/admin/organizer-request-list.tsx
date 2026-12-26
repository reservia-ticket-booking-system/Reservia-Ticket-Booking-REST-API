"use client";

import { CircleCheck, ClipboardList } from "lucide-react";
import { useState } from "react";
import { eventTypes } from "@/components/events/event-types";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { approveOrganizer } from "@/lib/actions/organizer-requests";
import type { ShownRequest } from "@/lib/organizer-requests";
import { requestStatuses } from "@/lib/request-status";
import { RejectOrganizer } from "./reject-organizer";

type RequestLineProps = {
  request: ShownRequest;
  onDone: (text: string) => void;
};

function RequestLine({ request, onDone }: RequestLineProps) {
  const { tone, name } = requestStatuses[request.status];

  return (
    <li className="flex flex-col gap-3 border-t border-line p-4 first:border-t-0 md:px-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-semibold break-words">
            {request.organizationName}
          </h2>
          <p className="text-label break-words">
            {request.name} · <span className="break-all">{request.email}</span>{" "}
            · <span className="font-mono">{request.phoneNumber}</span>
          </p>
          <p className="text-label text-ink-muted">
            {eventTypes[request.eventType].name} · {request.sentAt}
          </p>
        </div>
        <Badge tone={tone}>{name}</Badge>
      </div>
      <p className="max-w-3xl break-words whitespace-pre-line">
        {request.description}
      </p>
      {request.rejectReason && (
        <p className="text-label break-words text-ink-muted">
          Reason: {request.rejectReason}
        </p>
      )}
      {request.decidedBy && (
        <p className="text-label text-ink-muted">
          Answered by {request.decidedBy}
        </p>
      )}
      {request.status === "pending" && (
        <div className="flex flex-wrap gap-2">
          <ConfirmDialog
            tone="success"
            title={`Make ${request.name} an organizer?`}
            text={`${request.organizationName} can add places and events and sell tickets at once. A mail goes to ${request.email}.`}
            yes="Yes, approve"
            no="Not yet"
            icon={CircleCheck}
            action={async () => {
              const answer = await approveOrganizer(request.id);
              if (answer.saved) onDone(answer.saved);
              return answer;
            }}
            trigger={
              <Button>
                <CircleCheck size={20} aria-hidden />
                Approve
              </Button>
            }
          />
          <RejectOrganizer request={request} onDone={onDone} />
        </div>
      )}
    </li>
  );
}

export function OrganizerRequestList({
  requests,
}: {
  requests: ShownRequest[];
}) {
  const [done, setDone] = useState<string>();

  return (
    <>
      {done && <Notice tone="success" title={done} />}
      {requests.length > 0 ? (
        <ul
          aria-label="Organizer requests"
          className="overflow-hidden rounded-card bg-surface shadow-card"
        >
          {requests.map((request) => (
            <RequestLine key={request.id} request={request} onDone={setDone} />
          ))}
        </ul>
      ) : (
        <StateTile
          tone="neutral"
          icon={ClipboardList}
          title="No requests here"
          text="When somebody wants to sell tickets, every admin gets a mail."
        />
      )}
    </>
  );
}
