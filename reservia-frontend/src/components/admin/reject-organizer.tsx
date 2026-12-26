"use client";

import { OctagonX, Pencil } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { rejectOrganizer } from "@/lib/actions/organizer-requests";
import type { ShownRequest } from "@/lib/organizer-requests";
import { rules } from "@/lib/rules";

type RejectOrganizerProps = {
  request: ShownRequest;
  onDone: (text: string) => void;
};

export function RejectOrganizer({ request, onDone }: RejectOrganizerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await rejectOrganizer(request.id, form);
      if (answer.saved) {
        setIsOpen(false);
        onDone(answer.saved);
      }
      return answer;
    },
  );

  return (
    <Dialog
      tone="danger"
      title={`Reject ${request.organizationName}?`}
      description={`${request.name} stays a customer and can apply again.`}
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="danger-outline">
          <OctagonX size={20} aria-hidden />
          Reject
        </Button>
      }
    >
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex w-full flex-col gap-4"
      >
        <TextField
          label="Reason, the customer reads this"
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
          <Button type="submit" variant="danger" loading={isPending}>
            <OctagonX size={20} aria-hidden />
            Reject request
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
