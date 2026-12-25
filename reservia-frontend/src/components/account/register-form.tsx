"use client";

import { Mail, Smartphone, User } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { register } from "@/lib/actions/auth";
import { NewPasswordField } from "./new-password-field";
import { TextLink } from "./text-link";

export function RegisterForm({ next }: { next?: string }) {
  const { state, formAction, formRef, isPending } = useFormAction(register);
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
        label="Full name"
        name="name"
        icon={User}
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        error={state.fields?.name}
      />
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
      <TextField
        label="Phone (not required)"
        name="phoneNumber"
        type="tel"
        icon={Smartphone}
        autoComplete="tel"
        placeholder="01XXXXXXXXX"
        defaultValue={state.values?.phoneNumber}
        error={state.fields?.phoneNumber}
      />
      <NewPasswordField
        label="Password"
        name="password"
        error={state.fields?.password}
      />
      <Button type="submit" size="large" loading={isPending}>
        Create account
      </Button>
      <TextLink href={`/login${query}`}>Already have an account? Log in</TextLink>
    </form>
  );
}
