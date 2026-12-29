import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/page-title";
import { rules } from "@/lib/rules";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "The rules for booking seats, paying and using tickets on Reservia.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageTitle>Terms</PageTitle>
      <ul className="flex list-disc flex-col gap-3 pl-5 text-ink-muted">
        <li>
          One person can book up to {rules.seatsPerPerson} seats for one event.
        </li>
        <li>
          A seat is kept for {rules.holdMinutes} minutes. Without a payment it is
          free for everybody again.
        </li>
        <li>
          A booking is confirmed only when the payment has come. We check bKash
          payments made by hand ourselves, online payments are checked at once.
        </li>
        <li>
          A ticket is for one entry. The code on it changes every{" "}
          {rules.codeSeconds} seconds, only the live code opens the gate.
        </li>
      </ul>
    </>
  );
}
