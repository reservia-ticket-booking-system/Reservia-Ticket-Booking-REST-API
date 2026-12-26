"use client";

import { Mail, Smartphone, User } from "lucide-react";
import Link from "next/link";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { register } from "@/lib/actions/auth";
import { NewPasswordField } from "./new-password-field";
import { NextPageField, NextPageLink, type NextPage } from "./next-page";

export function RegisterForm({ next }: { next: NextPage }) {
  const { state, formAction, formRef, isPending } = useFormAction(register);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <FormError error={state.error} />
      <NextPageField next={next} />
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
      <p className="text-center text-label text-ink-muted">
        What we do with your data:{" "}
        <Link
          href="/privacy"
          className="font-semibold text-ink underline underline-offset-4 hover:text-brand-ink"
        >
          Privacy
        </Link>
      </p>
      <p className="text-center text-label text-ink-muted">
        Want to sell tickets?{" "}
        <Link
          href="/sell"
          className="font-semibold text-ink underline underline-offset-4 hover:text-brand-ink"
        >
          Apply as an organizer
        </Link>
      </p>
      <NextPageLink href="/login" next={next}>
        Already have an account? Log in
      </NextPageLink>
    </form>
  );
}
