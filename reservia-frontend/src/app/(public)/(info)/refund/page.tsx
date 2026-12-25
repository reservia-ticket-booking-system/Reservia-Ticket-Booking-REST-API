import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/page-title";
import { toneIcons, toneText, type Tone } from "@/components/ui/tone";
import { rules } from "@/lib/rules";

export const metadata: Metadata = { title: "Refunds" };

const steps: { tone: Tone; title: string; text: string }[] = [
  {
    tone: "success",
    title: `More than ${rules.cancelHours} hours before the start`,
    text: "Cancel in “My bookings”. The full amount is sent back to the bKash number you paid from.",
  },
  {
    tone: "warning",
    title: "Refund on its way",
    text: "We send the money by hand. The booking shows when it is done.",
  },
  {
    tone: "danger",
    title: `Less than ${rules.cancelHours} hours before the start`,
    text: "The booking cannot be cancelled any more.",
  },
];

export default function RefundPage() {
  return (
    <>
      <PageTitle>Refunds</PageTitle>
      <ul className="flex flex-col gap-6">
        {steps.map(({ tone, title, text }) => {
          const Icon = toneIcons[tone];
          return (
            <li key={title} className="flex gap-4">
              <Icon
                size={28}
                aria-hidden
                className={`shrink-0 ${toneText[tone]}`}
              />
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-ink-muted">{text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
