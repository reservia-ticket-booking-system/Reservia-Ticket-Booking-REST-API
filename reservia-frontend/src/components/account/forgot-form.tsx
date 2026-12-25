"use client";

import { Mail } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { forgotPassword } from "@/lib/actions/auth";
import { TextLink } from "./text-link";

export function ForgotForm() {
  const { state, formAction, formRef, isPending } =
    useFormAction(forgotPassword);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <FormError error={state.error} />
      <TextField
        label="Email"
        name="email"
        type="email"
        icon={Mail}
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fields?.email}
      />
      <Button type="submit" size="large" loading={isPending}>
        Send link
      </Button>
      {state.saved && (
        <Notice tone="success" title="Look in your mail">
          {state.saved}
        </Notice>
      )}
      <TextLink href="/login">Back to log in</TextLink>
    </form>
  );
}
