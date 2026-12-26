"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import type { FormState } from "@/lib/form-state";

const waitSeconds = 60;

export function ResendCode({ resend }: { resend: () => Promise<FormState> }) {
  const [round, setRound] = useState(0);
  const [mustWait, setMustWait] = useState(true);
  const [state, send, isPending] = useActionState(async (): Promise<FormState> => {
    const answer = await resend().catch((error) => keptForm(error));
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
