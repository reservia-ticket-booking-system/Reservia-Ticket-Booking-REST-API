"use client";

import { Mail, Pencil, Smartphone, User } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { saveUser } from "@/lib/actions/users";
import { roleNames } from "@/lib/user";
import type { ShownUser } from "@/lib/users";

type EditUserProps = { user: ShownUser; onDone: (text: string) => void };

function EditUserForm({ user, onDone }: EditUserProps) {
  const { state, formAction, formRef, isPending } = useFormAction(
    async (_state, form) => {
      const answer = await saveUser(user.id, form);
      if (answer.saved) onDone(answer.saved);
      return answer;
    },
  );
  const { values, fields } = state;

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex w-full flex-col gap-4"
    >
      <TextField
        label="Name"
        name="name"
        icon={User}
        required
        maxLength={100}
        autoComplete="off"
        defaultValue={values?.name ?? user.name}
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
        defaultValue={values?.email ?? user.email}
        error={fields?.email}
      />
      <TextField
        label="Phone (not required)"
        name="phoneNumber"
        type="tel"
        icon={Smartphone}
        autoComplete="off"
        placeholder="01XXXXXXXXX"
        defaultValue={values?.phoneNumber ?? user.phoneNumber ?? ""}
        error={fields?.phoneNumber}
      />
      {!user.isYou && (
        <SelectField
          label="Role"
          name="role"
          key={`role ${values?.role ?? user.role}`}
          defaultValue={values?.role ?? user.role}
          error={fields?.role}
        >
          {Object.entries(roleNames).map(([role, name]) => (
            <option key={role} value={role}>
              {name}
            </option>
          ))}
        </SelectField>
      )}
      <FormError error={state.error} />
      <div className="flex flex-wrap gap-3">
        <DialogClose>
          <Button variant="secondary">Close</Button>
        </DialogClose>
        <Button type="submit" loading={isPending}>
          Save
        </Button>
      </div>
    </form>
  );
}

export function EditUser({ user, onDone }: EditUserProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog
      title={`Change ${user.name}`}
      description="An admin sees and changes everything. An organizer sells tickets."
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="plain" size="icon" aria-label={`Change ${user.name}`}>
          <Pencil size={20} aria-hidden className="text-ink-muted" />
        </Button>
      }
    >
      <EditUserForm
        user={user}
        onDone={(text) => {
          setIsOpen(false);
          onDone(text);
        }}
      />
    </Dialog>
  );
}
