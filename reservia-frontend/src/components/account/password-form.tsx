"use client";

import { Lock } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { PasswordField } from "@/components/ui/password-field";
import { changePassword } from "@/lib/actions/auth";
import { NewPasswordField } from "./new-password-field";

export function PasswordForm() {
  const { state, formAction, formRef } = useFormAction(changePassword);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <PasswordField
        label="Password now"
        name="currentPassword"
        required
        autoComplete="current-password"
        error={state.fields?.currentPassword}
      />
      <NewPasswordField
        label="New password"
        name="newPassword"
        error={state.fields?.newPassword}
      />
      <p className="text-label text-ink-muted">
        You are logged out on every device and log in with the new one.
      </p>
      <FormError error={state.error} />
      <SubmitButton className="self-start">
        <Lock size={20} aria-hidden />
        Save password
      </SubmitButton>
    </form>
  );
}
