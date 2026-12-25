import type { ReactNode } from "react";
import { SeatLook } from "@/components/booking/seat-look";
import { Badge } from "@/components/ui/badge";
import { toneText, type Tone } from "@/components/ui/tone";
import type { SeatAvailability } from "@/lib/api/types";
import { rules } from "@/lib/rules";

const fewSeats: SeatAvailability[] = [
  "Available",
  "Unavailable",
  "Available",
  "Held by you",
  "Held by you",
  "Unavailable",
  "Blocked",
  "Available",
];

function SeatsPicture() {
  return (
    <div className="grid rotate-x-35 grid-cols-4 gap-2.5 transform-3d">
      {fewSeats.map((availability, index) => (
        <SeatLook
          key={index}
          availability={availability}
          className={`size-10 shadow-[0_5px_0_rgb(0_0_0/0.3)] ${availability === "Held by you" ? "translate-z-6" : ""}`}
        />
      ))}
    </div>
  );
}

function RingPicture() {
  return (
    <div className="grid size-32 rotate-y-25 place-items-center rounded-full border-8 border-brand font-mono text-xl font-semibold shadow-raised">
      14:42
    </div>
  );
}

function TicketPicture() {
  return (
    <div className="flex w-52 -rotate-y-20 rotate-x-10 flex-col gap-3 rounded-card bg-surface p-4 shadow-raised">
      <Badge tone="success">Confirmed</Badge>
      <p className="font-semibold">Night Frequencies Live</p>
      <p className="border-t border-dashed border-line-strong pt-3 font-mono text-label">
        RSV-7K2M-9QXA
      </p>
    </div>
  );
}

const steps: { tone: Tone; name: string; text: string; picture: ReactNode }[] =
  [
    {
      tone: "brand",
      name: "Pick",
      text: `Tap a green seat. Up to ${rules.seatsPerPerson} seats.`,
      picture: <SeatsPicture />,
    },
    {
      tone: "warning",
      name: "Hold",
      text: `The seat is kept for ${rules.holdMinutes} minutes. Watch the ring.`,
      picture: <RingPicture />,
    },
    {
      tone: "success",
      name: "Pay",
      text: "Send bKash, type the transaction ID, get the ticket.",
      picture: <TicketPicture />,
    },
  ];

export function HowItWorks() {
  return (
    <section className="bg-surface-raised py-16 md:py-24">
      <div className="page-width flex flex-col gap-8">
        <h2 className="font-display text-headline font-bold tracking-tight">
          Pick. Hold. Pay.
        </h2>
        <ol className="grid gap-6 lg:grid-cols-3">
          {steps.map(({ tone, name, text, picture }, index) => (
            <li
              key={name}
              className="rise-3d flex flex-col gap-5 rounded-card bg-surface p-5 shadow-card md:p-6"
            >
              <div className="flex items-center justify-between">
                <span
                  aria-hidden
                  className={`font-display text-headline leading-none font-bold ${toneText[tone]}`}
                >
                  {index + 1}
                </span>
                <Badge tone={tone}>{name}</Badge>
              </div>
              <div
                aria-hidden
                className="grid h-60 place-items-center overflow-hidden rounded-card bg-surface-raised perspective-[700px]"
              >
                {picture}
              </div>
              <p className="text-ink-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
