"use client";

import Link from "next/link";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Notice } from "@/components/ui/notice";
import { PasswordField } from "@/components/ui/password-field";
import { resetPassword } from "@/lib/actions/auth";
import { NewPasswordField } from "./new-password-field";

export function ResetForm({ token }: { token: string }) {
  const { state, formAction, formRef, isPending } =
    useFormAction(resetPassword);
  const isLinkOld = !token || state.error?.code === "RESET_LINK_INVALID";

  if (isLinkOld || state.fields?.token) {
    return (
      <Notice
        tone="danger"
        title="This link is too old"
        urgent
        action={
          <Link href="/forgot-password" className={buttonStyles("secondary")}>
            New link
          </Link>
        }
      >
        Ask for a new one.
      </Notice>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-5"
    >
      <FormError error={state.error} />
      <input type="hidden" name="token" value={token} />
      <NewPasswordField
        label="New password"
        name="newPassword"
        error={state.fields?.newPassword}
      />
      <PasswordField
        label="Same password again"
        name="repeatPassword"
        autoComplete="new-password"
        required
        error={state.fields?.repeatPassword}
      />
      <Button type="submit" size="large" loading={isPending}>
        Save password
      </Button>
    </form>
  );
}
