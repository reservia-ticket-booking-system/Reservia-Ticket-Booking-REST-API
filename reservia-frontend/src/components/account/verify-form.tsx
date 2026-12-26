"use client";

import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { resendCode, verifyEmail } from "@/lib/actions/auth";
import { CodeField } from "./code-field";
import { ResendCode } from "./resend-code";

export function VerifyForm({ next }: { next?: string }) {
  const { state, formAction, formRef, isPending } = useFormAction(verifyEmail);

  return (
    <div className="flex flex-col gap-5">
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormError error={state.error} />
        <input type="hidden" name="next" value={next ?? ""} />
        <CodeField error={state.fields?.code} />
        <Button type="submit" size="large" loading={isPending}>
          Confirm
        </Button>
      </form>
      <ResendCode resend={resendCode} />
    </div>
  );
}
