"use client";

import { Armchair, Plus, Rows3 } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { addSeat } from "@/lib/actions/seats";
import { rules } from "@/lib/rules";

type AddSeatProps = { eventId: number; onSaved: (text: string) => void };

export function AddSeat({ eventId, onSaved }: AddSeatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { state, formAction, formRef } = useFormAction(async (old, form) => {
    const answer = await addSeat(eventId, old, form);
    if (answer.saved) {
      setIsOpen(false);
      onSaved(answer.saved);
    }
    return answer;
  });
  const { values, fields } = state;

  return (
    <Dialog
      title="Add a seat"
      description="Rows go from A to Z, then AA, AB and so on."
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="secondary">
          <Plus size={20} aria-hidden />
          Add a seat
        </Button>
      }
    >
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex w-full flex-col gap-5"
      >
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Row"
            name="row"
            icon={Rows3}
            required
            maxLength={2}
            autoComplete="off"
            autoCapitalize="characters"
            hint="Like A"
            defaultValue={values?.row}
            error={fields?.row}
          />
          <TextField
            label="Number"
            name="number"
            icon={Armchair}
            inputMode="numeric"
            required
            maxLength={2}
            hint={`1 to ${rules.mostSeatsInRow}`}
            defaultValue={values?.number}
            error={fields?.number}
          />
        </div>
        <Switch
          key={values?.isAccessible}
          label="For a wheelchair"
          name="isAccessible"
          defaultChecked={values?.isAccessible === "true"}
        />
        <FormError error={state.error} />
        <div className="flex flex-wrap gap-3">
          <SubmitButton>
            <Plus size={20} aria-hidden />
            Add
          </SubmitButton>
          <DialogClose>
            <Button variant="secondary">Close</Button>
          </DialogClose>
        </div>
      </form>
    </Dialog>
  );
}
