import {
  Clock,
  Cookie,
  Eye,
  IdCard,
  MessageSquareText,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/page-title";
import { helpAddress } from "@/lib/help-address";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Reservia saves about you, who can see it and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

const parts: { icon: LucideIcon; title: string; lines: string[] }[] = [
  {
    icon: IdCard,
    title: "What we save",
    lines: [
      "Your name, email and, if you give it, your phone number. We need them for your account and to send you tickets and news about your event.",
      "Your password only in a form that nobody can read, not even us.",
      "Your bookings and tickets.",
      "When you ask to sell tickets: the name, email and phone number of your organization and what you write about your events.",
      "The bKash number you paid from and the transaction ID. We need them to find your payment and to send money back.",
      "Your internet address. It helps us to stop people who attack the site or guess passwords.",
    ],
  },
  {
    icon: Eye,
    title: "Who can see it",
    lines: [
      "Our team, to check payments and to help you.",
      "The organizer of an event you booked sees your name, your contact details and your seats for that event.",
      "SSLCommerz, when you pay online. It gets your name, email, phone number and what you booked. Your card number goes only to SSLCommerz, we never see it.",
      "Our mail provider, because it delivers our mails to you.",
      "Google, if you log in with Google. We get your name and email from there, never your Google password.",
      "We do not sell your data and we show no advertising.",
    ],
  },
  {
    icon: MessageSquareText,
    title: "The assistant",
    lines: [
      "When you ask the assistant something, your question goes to Google, because Google’s AI writes the answer. People at Google may read it.",
      "When you are logged in, your newest bookings go with it: event, seats, price and state, but not your name, email or phone number.",
      "We hide mail addresses, phone numbers and ticket numbers that you type. A name we cannot recognise, so do not write private things there.",
      "We do not save the talk.",
    ],
  },
  {
    icon: Cookie,
    title: "Cookies",
    lines: [
      "We use cookies only to keep you logged in and to finish a new account. Your browser also remembers light or dark mode.",
      "We have no cookies for advertising. The Google button on the login page comes from Google and can set its own cookies.",
    ],
  },
  {
    icon: Clock,
    title: "How long we keep it",
    lines: [
      "Your account stays until you ask us to delete it.",
      "Bookings and payments stay after that too, because we must be able to show who paid for what.",
      "Every day we save a copy of the data, in case something breaks. Deleted data stays in the old copies for some days.",
    ],
  },
  {
    icon: Trash2,
    title: "What you can do",
    lines: [
      "Change your name and phone number in your profile.",
      "Ask us what we know about you, or ask us to correct or delete it. Write from the email of your account, so we know it is you.",
      "If you have booked something, we close your account, but your details stay with the booking.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageTitle text="What we know about you, and why.">Privacy</PageTitle>
      {parts.map(({ icon: Icon, title, lines }) => (
        <section key={title} className="flex gap-4">
          <Icon size={28} aria-hidden className="shrink-0 text-brand-ink" />
          <div className="flex min-w-0 flex-col gap-2">
            <h2 className="text-card font-semibold">{title}</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-ink-muted">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
      ))}
      <p className="text-ink-muted">
        Write to{" "}
        <a
          href={`mailto:${helpAddress}`}
          className="font-semibold text-ink underline underline-offset-4 hover:text-brand-ink"
        >
          {helpAddress}
        </a>
      </p>
    </>
  );
}
