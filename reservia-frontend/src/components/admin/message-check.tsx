"use client";

import {
  Banknote,
  CircleCheck,
  ClockFading,
  OctagonX,
  Search,
  Smartphone,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { useIsReady } from "@/components/forms/use-is-ready";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextArea } from "@/components/ui/text-area";
import { toneText, type Tone } from "@/components/ui/tone";
import { matchMessages, type MatchState } from "@/lib/actions/payments";
import type { SmsAnswer, SmsMatches } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { rules } from "@/lib/rules";

const answers: Record<
  SmsAnswer,
  { name: string; text: string; tone: Tone; icon: LucideIcon }
> = {
  confirmed: {
    name: "Confirmed",
    text: "The customer has the tickets.",
    tone: "success",
    icon: CircleCheck,
  },
  already_checked: {
    name: "Already checked",
    text: "Nothing left to do.",
    tone: "neutral",
    icon: ClockFading,
  },
  not_found: {
    name: "Not found",
    text: "No customer has sent this ID yet.",
    tone: "warning",
    icon: Search,
  },
  amount_differs: {
    name: "Other amount",
    text: "This is not the price of the booking.",
    tone: "danger",
    icon: Banknote,
  },
  sender_differs: {
    name: "Other number",
    text: "The customer wrote another bKash number.",
    tone: "warning",
    icon: Smartphone,
  },
  not_confirmed: {
    name: "Not confirmed",
    text: "The seats may be gone. Check it by hand.",
    tone: "warning",
    icon: TriangleAlert,
  },
  unreadable: {
    name: "Not readable",
    text: "Copy the whole message about received money.",
    tone: "danger",
    icon: OctagonX,
  },
};

function Matches({ confirmed, results }: SmsMatches) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <h3 className="font-semibold">
        {confirmed} of {results.length} confirmed
      </h3>
      <ul>
        {results.map(({ result, transactionId, amount, paymentId }, index) => {
          const { name, text, tone, icon: Icon } = answers[result];
          return (
            <li key={index} className="flex gap-3 border-t border-line py-3">
              <Icon
                size={20}
                aria-hidden
                className={`mt-0.5 shrink-0 ${toneText[tone]}`}
              />
              <div className="min-w-0 text-label">
                <p className="font-semibold">{name}</p>
                <p>
                  <span className="font-mono">
                    {transactionId ?? `Message ${index + 1}`}
                  </span>
                  {amount !== null && ` · ${formatMoney(amount)}`}
                </p>
                <p className="text-ink-muted">{text}</p>
                {paymentId !== null && result !== "confirmed" && (
                  <Link
                    href={`/admin/payments?search=${transactionId}`}
                    className="-mb-2 inline-flex min-h-12 items-center font-semibold text-brand-ink hover:underline"
                  >
                    Show this payment
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MessageCheck() {
  const isReady = useIsReady();
  const keepForm = (last: MatchState, form: FormData): Promise<MatchState> =>
    matchMessages(last, form).catch((error) => keptForm(error, form));
  const [state, formAction, isPending] = useActionState(
    isReady ? keepForm : matchMessages,
    {},
  );

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-card font-semibold">Paste bKash messages</h2>
        <p className="text-label text-ink-muted">
          Copy up to {rules.messagesAtOnce} messages from the phone. Every match
          is confirmed at once.
        </p>
      </div>
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <TextArea
          label="Messages"
          name="messages"
          maxLength={rules.messageLetters}
          spellCheck={false}
          autoComplete="off"
          hint="ID, amount and number must all be the same."
          defaultValue={state.values?.messages}
          error={state.fields?.messages}
        />
        <FormError error={state.error} />
        <Button type="submit" loading={isPending}>
          {!isPending && <Search size={20} aria-hidden />}
          Check messages
        </Button>
      </form>
      {state.matches && <Matches {...state.matches} />}
    </Card>
  );
}
