"use client";

import { Mail } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";
import { login } from "@/lib/actions/auth";
import { TextLink } from "./text-link";

export function LoginForm({ next }: { next?: string }) {
  const { state, formAction, formRef, isPending } = useFormAction(login);
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <FormError error={state.error} />
      <input type="hidden" name="next" value={next ?? ""} />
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
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        error={state.fields?.password}
      />
      <TextLink href="/forgot-password" className="-my-2 self-end">
        Forgot password?
      </TextLink>
      <Button type="submit" size="large" loading={isPending}>
        Log in
      </Button>
      <TextLink href={`/register${query}`}>New here? Create an account</TextLink>
    </form>
  );
}
