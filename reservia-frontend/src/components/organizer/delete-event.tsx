"use client";

import { Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteEvent } from "@/lib/actions/events";

type DeleteEventProps = { eventId: number; name: string };

export function DeleteEvent({ eventId, name }: DeleteEventProps) {
  return (
    <ConfirmDialog
      title="Delete this event?"
      text={`${name} and all its seats go away. This cannot be undone.`}
      yes="Yes, delete"
      no="Keep it"
      icon={Trash2}
      action={() => deleteEvent(eventId)}
      trigger={
        <Button
          variant="plain"
          size="icon"
          aria-label={`Delete ${name}`}
          title="Delete"
          className="text-danger! hover:bg-danger-soft!"
        >
          <Trash2 size={20} aria-hidden />
        </Button>
      }
    />
  );
}
