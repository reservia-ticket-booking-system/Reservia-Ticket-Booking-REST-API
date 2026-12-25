"use client";

import type { LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import type { FormState } from "@/lib/form-state";
import { FormError } from "./form-error";
import { SubmitButton } from "./submit-button";
import { useFormAction } from "./use-form-action";

type ConfirmDialogProps = {
  title: string;
  text: ReactNode;
  yes: string;
  no: string;
  icon: LucideIcon;
  tone?: "danger" | "success";
  trigger: ReactNode;
  action: () => Promise<FormState>;
};

export function ConfirmDialog({
  title,
  text,
  yes,
  no,
  icon: Icon,
  tone = "danger",
  trigger,
  action,
}: ConfirmDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { state, formAction, formRef } = useFormAction(async () => {
    const answer = await action();
    if (!answer.error) setIsOpen(false);
    return answer;
  });

  return (
    <Dialog
      tone={tone}
      title={title}
      description={text}
      trigger={trigger}
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <FormError error={state.error} />
      <DialogClose>
        <Button variant="secondary">{no}</Button>
      </DialogClose>
      <form ref={formRef} action={formAction}>
        <SubmitButton variant={tone === "danger" ? "danger" : "primary"}>
          <Icon size={20} aria-hidden />
          {yes}
        </SubmitButton>
      </form>
    </Dialog>
  );
}
