"use client";

import { Building2, CircleCheck, Mail, Send, Smartphone } from "lucide-react";
import { useState } from "react";
import { CodeField } from "@/components/account/code-field";
import { ResendCode } from "@/components/account/resend-code";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { StateTile } from "@/components/states/state-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import {
  askToBeOrganizer,
  confirmRequest,
  resendRequestCode,
} from "@/lib/actions/organizer-requests";
import type { FormState } from "@/lib/form-state";
import { rules } from "@/lib/rules";

export function SellSteps({ waitingEmail }: { waitingEmail?: string }) {
  const { state, formAction, formRef, isPending } =
    useFormAction(askToBeOrganizer);
  const {
    state: confirmed,
    formAction: confirm,
    formRef: codeRef,
    isPending: isConfirming,
  } = useFormAction(confirmRequest);
  const [changed, setChanged] = useState<FormState>();
  const { values, fields, error, saved } = state;
  const email = saved ?? waitingEmail;

  if (confirmed.saved) {
    return (
      <div role="status">
        <StateTile
          tone="success"
          icon={CircleCheck}
          title="We have your request"
          text={`We read it and send the answer to ${confirmed.saved}. You can close this page.`}
        />
      </div>
    );
  }

  if (email && !fields && !error && changed !== state) {
    return (
      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-section font-semibold">Type the code</h2>
          <p className="text-ink-muted" role="status">
            We sent 6 digits to{" "}
            <span className="break-all text-ink">{email}</span>.
          </p>
        </div>
        <form
          ref={codeRef}
          action={confirm}
          noValidate
          className="flex flex-col gap-5"
        >
          <FormError error={confirmed.error} />
          <CodeField error={confirmed.fields?.code} />
          <Button type="submit" size="large" loading={isConfirming}>
            Confirm
          </Button>
        </form>
        <div>
          <ResendCode key={email} resend={resendRequestCode} />
          <Button
            variant="plain"
            className="-ml-5"
            onClick={() => setChanged(state)}
          >
            Wrong email? Change it
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-section font-semibold">Tell us about you</h2>
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <TextField
          label="Organization"
          name="organizationName"
          icon={Building2}
          autoComplete="organization"
          required
          maxLength={100}
          defaultValue={values?.organizationName}
          error={fields?.organizationName}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          required
          maxLength={150}
          defaultValue={values?.email ?? waitingEmail}
          error={fields?.email}
        />
        <TextField
          label="Phone"
          name="phoneNumber"
          type="tel"
          icon={Smartphone}
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          required
          defaultValue={values?.phoneNumber}
          error={fields?.phoneNumber}
        />
        <TextArea
          label="What do you organize?"
          name="description"
          required
          maxLength={rules.requestLetters}
          hint="For example: four concerts a year in Dhaka, about 500 guests."
          defaultValue={values?.description}
          error={fields?.description}
        />
        <FormError error={error} />
        <Button type="submit" size="large" loading={isPending}>
          <Send size={20} aria-hidden />
          Send request
        </Button>
      </form>
    </Card>
  );
}
