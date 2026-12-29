import type { Metadata } from "next";
import { Suspense } from "react";
import { SellPanel } from "@/components/sell/sell-panel";
import { SafeArea } from "@/components/states/safe-area";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "For organizers",
  description:
    "Sell seats for your concert, movie, bus or seminar with Reservia.",
  alternates: { canonical: "/sell" },
};

const steps = [
  {
    name: "Apply",
    text: "Fill in the short form. We send a code to your email.",
  },
  {
    name: "Wait for a yes",
    text: "We read it and answer by mail, with a link to choose your password.",
  },
  {
    name: "Sell",
    text: "Add your place, then your event with seats and price. At the gate you scan tickets with your phone.",
  },
];

export default function SellPage() {
  return (
    <div className="page-width grid gap-10 pt-10 md:pt-14 lg:grid-cols-2 lg:items-start lg:gap-16">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-headline font-bold tracking-tight">
            Sell tickets with Reservia
          </h1>
          <p className="text-lg text-ink-muted">
            Your guests pick their own seat on a live map. You see every sale at
            once.
          </p>
        </div>
        <ol className="flex flex-col gap-6">
          {steps.map(({ name, text }, index) => (
            <li key={name} className="flex gap-4">
              <span
                aria-hidden
                className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-lg font-bold text-brand-ink"
              >
                {index + 1}
              </span>
              <div>
                <h2 className="text-card font-semibold">{name}</h2>
                <p className="text-ink-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <SafeArea title="We could not load the form">
        <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
          <SellPanel />
        </Suspense>
      </SafeArea>
    </div>
  );
}
