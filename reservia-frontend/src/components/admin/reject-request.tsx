"use client";

import { Pencil, Undo2 } from "lucide-react";
import type { RefObject } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { rejectCancelRequest } from "@/lib/actions/event-status";
import { rules } from "@/lib/rules";

type RejectRequestProps = {
  eventId: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onRejected: () => void;
  returnTo: RefObject<HTMLElement | null>;
};

type RejectFormProps = Pick<RejectRequestProps, "eventId" | "onRejected">;

function RejectForm({ eventId, onRejected }: RejectFormProps) {
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await rejectCancelRequest(eventId, form);
      if (answer.saved) onRejected();
      return answer;
    },
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex w-full flex-col gap-4"
    >
      <TextField
        label="Reason, the organizer reads this"
        name="reason"
        icon={Pencil}
        required
        autoComplete="off"
        maxLength={rules.reasonLetters}
        defaultValue={state.values?.reason}
        error={state.fields?.reason}
      />
      <FormError error={state.error} />
      <div className="flex flex-wrap gap-3">
        <DialogClose>
          <Button variant="secondary">Not yet</Button>
        </DialogClose>
        <Button type="submit" loading={isPending}>
          <Undo2 size={20} aria-hidden />
          Keep the event
        </Button>
      </div>
    </form>
  );
}

export function RejectRequest({
  eventId,
  isOpen,
  onOpenChange,
  onRejected,
  returnTo,
}: RejectRequestProps) {
  return (
    <Dialog
      title="Say no to this request?"
      description="The event goes on and all bookings stay. The sale stays closed until the organizer opens it again."
      open={isOpen}
      onOpenChange={onOpenChange}
      returnTo={returnTo}
    >
      <RejectForm eventId={eventId} onRejected={onRejected} />
    </Dialog>
  );
}
