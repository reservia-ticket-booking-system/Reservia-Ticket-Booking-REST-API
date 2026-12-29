import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/page-title";
import { rules } from "@/lib/rules";

export const metadata: Metadata = {
  title: "Questions",
  description:
    "Answers about picking seats, paying with bKash, tickets on your phone and refunds.",
  alternates: { canonical: "/faq" },
};

const questions = [
  {
    ask: "Do I need an account?",
    answer:
      "Not to look at events and their free seats. You need one to pick seats, because your tickets are saved in it.",
  },
  {
    ask: "How long is my seat kept?",
    answer: `${rules.holdMinutes} minutes. The ring on the screen shows how much is left. After that the seat is free for everybody again.`,
  },
  {
    ask: "How do I pay?",
    answer:
      "Choose “Pay online” when the payment page shows it, and pay by card, bKash, Nagad or bank. Or send the exact amount with bKash to the number on the page, then type the transaction ID and the number you paid from.",
  },
  {
    ask: "When do I get my ticket?",
    answer:
      "Right after an online payment. When you sent the money by hand, we compare your transaction ID with our bKash messages first. Your tickets are in “My tickets” and we send you a mail.",
  },
  {
    ask: "How many seats can I take?",
    answer: `Up to ${rules.seatsPerPerson} seats for one event.`,
  },
  {
    ask: "Can I cancel my booking?",
    answer: `Yes, up to ${rules.cancelHours} hours before the start. Open “My bookings” and cancel it there. You get the full amount back.`,
  },
  {
    ask: "What if the event is moved or cancelled?",
    answer:
      "We send you a mail. When it is moved, your ticket works on the new date, or you cancel and get your money back. When it is cancelled, you get the full amount back.",
  },
  {
    ask: "Can I send a screenshot of my ticket?",
    answer: `No. The code on the ticket changes every ${rules.codeSeconds} seconds, so a screenshot does not open the gate.`,
  },
  {
    ask: "What if my phone is dead at the gate?",
    answer:
      "Tell the ticket number, for example RSV-7K2M-9QXA. The organizer finds your ticket with it and checks your name, so bring an ID card.",
  },
  {
    ask: "How can I sell tickets for my event?",
    answer:
      "Fill in the short form on the page “For organizers” with the email of your organization. We answer by mail. After a yes you choose a password and make your first event.",
  },
];

export default function FaqPage() {
  return (
    <>
      <PageTitle>Questions</PageTitle>
      <div className="flex flex-col gap-3">
        {questions.map(({ ask, answer }, index) => (
          <details
            key={ask}
            open={index === 0}
            className="group rounded-card bg-surface shadow-card"
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-card px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              {ask}
              <Plus
                size={20}
                aria-hidden
                className="shrink-0 text-brand-ink transition-transform duration-280 group-open:rotate-45"
              />
            </summary>
            <p className="px-5 pb-5 text-ink-muted">{answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
