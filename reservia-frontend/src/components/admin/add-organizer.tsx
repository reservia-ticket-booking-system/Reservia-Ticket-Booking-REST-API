"use client";

import { Mail, Plus, Smartphone, User } from "lucide-react";
import { useState } from "react";
import { NewPasswordField } from "@/components/account/new-password-field";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { addOrganizer } from "@/lib/actions/users";

export function AddOrganizer() {
  const [made, setMade] = useState(0);
  const { state, formAction, formRef, isPending } = useFormAction(
    async (before, form) => {
      const answer = await addOrganizer(before, form);
      if (answer.saved) setMade((count) => count + 1);
      return answer;
    },
  );
  const { values, fields } = state;

  return (
    <Card>
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <h2 className="text-card font-semibold">New organizer</h2>
        <TextField
          label="Name"
          name="name"
          icon={User}
          required
          maxLength={100}
          autoComplete="off"
          defaultValue={values?.name}
          error={fields?.name}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          required
          maxLength={150}
          autoComplete="off"
          defaultValue={values?.email}
          error={fields?.email}
        />
        <TextField
          label="Phone (not required)"
          name="phoneNumber"
          type="tel"
          icon={Smartphone}
          autoComplete="off"
          placeholder="01XXXXXXXXX"
          defaultValue={values?.phoneNumber}
          error={fields?.phoneNumber}
        />
        <NewPasswordField
          key={made}
          label="First password"
          name="password"
          error={fields?.password}
        />
        <FormError error={state.error} />
        {state.saved && (
          <Notice tone="success" title={state.saved}>
            Tell them the email and the first password yourself.
          </Notice>
        )}
        <Button type="submit" loading={isPending}>
          <Plus size={20} aria-hidden />
          Make account
        </Button>
      </form>
    </Card>
  );
}
