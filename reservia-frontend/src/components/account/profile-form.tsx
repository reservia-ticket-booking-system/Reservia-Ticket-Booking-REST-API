"use client";

import { CircleCheck, Mail, Smartphone, User } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { saveProfile } from "@/lib/actions/auth";
import type { User as Account } from "@/lib/api/types";

export function ProfileForm({ user }: { user: Account }) {
  const { state, formAction, formRef } = useFormAction(saveProfile);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <TextField
        label="Full name"
        name="name"
        icon={User}
        required
        autoComplete="name"
        maxLength={100}
        defaultValue={state.values?.name ?? user.name}
        error={state.fields?.name}
      />
      <TextField
        label="Email"
        type="email"
        icon={Mail}
        readOnly
        value={user.email}
        hint="The email cannot be changed."
      />
      <TextField
        label="Phone"
        name="phoneNumber"
        type="tel"
        icon={Smartphone}
        autoComplete="tel"
        maxLength={14}
        placeholder="01XXXXXXXXX"
        defaultValue={state.values?.phoneNumber ?? user.phoneNumber ?? ""}
        error={state.fields?.phoneNumber}
      />
      <FormError error={state.error} />
      {state.saved && <Notice tone="success" title={state.saved} />}
      <SubmitButton className="self-start">
        <CircleCheck size={20} aria-hidden />
        Save
      </SubmitButton>
    </form>
  );
}
