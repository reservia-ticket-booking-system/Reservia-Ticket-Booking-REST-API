"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { resendCode, verifyEmail } from "@/lib/actions/auth";
import type { FormState } from "@/lib/form-state";
import { CodeField } from "./code-field";

const waitSeconds = 60;

function ResendCode() {
  const [round, setRound] = useState(0);
  const [mustWait, setMustWait] = useState(true);
  const [state, send, isPending] = useActionState(async (): Promise<FormState> => {
    const answer = await resendCode().catch((error) => keptForm(error));
    if (answer.error?.code === "SERVICE_UNAVAILABLE") return answer;
    setRound((last) => last + 1);
    setMustWait(true);
    return answer;
  }, {});

  return (
    <form action={send} className="flex flex-col gap-3">
      <FormError error={state.error} />
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 text-label text-ink-muted">
        <p role="status">{state.saved ?? "No mail? Look in spam."}</p>
        {mustWait ? (
          <p>
            Send again in{" "}
            <Countdown
              key={round}
              seconds={waitSeconds}
              onEnd={() => setMustWait(false)}
            />
          </p>
        ) : (
          <Button type="submit" variant="plain" loading={isPending}>
            Send again
          </Button>
        )}
      </div>
    </form>
  );
}

export function VerifyForm({ next }: { next?: string }) {
  const { state, formAction, formRef, isPending } = useFormAction(verifyEmail);

  return (
    <div className="flex flex-col gap-5">
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormError error={state.error} />
        <input type="hidden" name="next" value={next ?? ""} />
        <CodeField error={state.fields?.code} />
        <Button type="submit" size="large" loading={isPending}>
          Confirm
        </Button>
      </form>
      <ResendCode />
    </div>
  );
}
