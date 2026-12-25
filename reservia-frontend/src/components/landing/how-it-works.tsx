import { Fragment, type ReactNode } from "react";
import { SeatLook } from "@/components/booking/seat-look";
import { Badge } from "@/components/ui/badge";
import { toneText, type Tone } from "@/components/ui/tone";
import type { SeatAvailability } from "@/lib/api/types";
import { rules } from "@/lib/rules";
import styles from "./landing.module.css";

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
      {fewSeats.map((availability, index) =>
        availability === "Held by you" ? (
          <span key={index} className="relative size-10 transform-3d">
            <SeatLook availability="Available" className="size-full" />
            <SeatLook
              availability={availability}
              className={`absolute inset-0 transform-[translateZ(1.5rem)] shadow-[0_5px_0_rgb(0_0_0/0.3)] ${styles.held}`}
            />
          </span>
        ) : (
          <SeatLook
            key={index}
            availability={availability}
            className="size-10 shadow-[0_5px_0_rgb(0_0_0/0.3)]"
          />
        ),
      )}
    </div>
  );
}

function RingPicture() {
  return (
    <div
      className={`grid size-32 rotate-y-25 place-items-center rounded-full border-8 border-brand font-mono text-xl font-semibold shadow-raised ${styles.ring}`}
    >
      14:42
    </div>
  );
}

function TicketPicture() {
  return (
    <div className="relative w-52 transform-3d">
      <span className="absolute inset-0 -rotate-y-20 rotate-x-10 rounded-card border-2 border-dashed border-line-strong" />
      <div
        className={`flex -rotate-y-20 rotate-x-10 flex-col gap-3 rounded-card bg-surface p-4 shadow-raised ${styles.paid}`}
      >
        <Badge tone="success">Confirmed</Badge>
        <p className="font-semibold">Night Frequencies Live</p>
        <p className="border-t border-dashed border-line-strong pt-3 font-mono text-label">
          RSV-7K2M-9QXA
        </p>
      </div>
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
    <section className={`bg-surface-raised py-16 md:py-24 ${styles.story}`}>
      <div className={`page-width flex flex-col gap-8 ${styles.stage}`}>
        <h2 className="font-display text-headline font-bold tracking-tight">
          {steps.map(({ name }, index) => (
            <Fragment key={name}>
              {index > 0 && " "}
              <span className={styles.word}>{name}.</span>
            </Fragment>
          ))}
        </h2>
        <div className={styles.table}>
          <ol className={`grid gap-6 lg:grid-cols-3 ${styles.ticket}`}>
            {steps.map(({ tone, name, text, picture }, index) => (
              <li
                key={name}
                className={`rise-3d flex flex-col gap-5 rounded-card bg-surface p-5 shadow-card md:p-6 ${styles.part}`}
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
      </div>
    </section>
  );
}
