import { Search } from "lucide-react";
import Link from "next/link";
import { EventShelf } from "@/components/events/event-shelf";
import { TypeLinks } from "@/components/events/type-links";
import { HallStory } from "@/components/landing/hall/hall-story";
import { HeroTicket } from "@/components/landing/hero-ticket";
import { HowItWorks } from "@/components/landing/how-it-works";
import styles from "@/components/landing/landing.module.css";
import { SafeTicket } from "@/components/landing/safe-ticket";
import { SampleTicket } from "@/components/landing/sample-ticket";
import { SeatDemo } from "@/components/landing/seat-demo";
import { SeatField } from "@/components/landing/seat-field";
import { buttonStyles } from "@/components/ui/button-styles";
import {
  toneIcons,
  toneSoft,
  toneText,
  type Tone,
} from "@/components/ui/tone";
import { rules } from "@/lib/rules";

const colours: { tone: Tone; title: string; text: string }[] = [
  { tone: "success", title: "Green is done", text: "Paid, confirmed, welcome." },
  { tone: "warning", title: "Yellow is wait", text: "In review, or time is short." },
  { tone: "danger", title: "Red is stop", text: "Rejected or cancelled." },
  { tone: "neutral", title: "Grey is over", text: "Expired or already used." },
  { tone: "brand", title: "Orange is yours", text: "Your seat, your next step." },
];

const numbers = [
  { value: `${rules.holdMinutes} min`, text: "to pay while your seat is kept" },
  {
    value: `${rules.codeSeconds} sec`,
    text: "and the code on your ticket is new",
  },
  {
    value: `${rules.seatsPerPerson} seats`,
    text: "for you and your friends, per event",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col gap-16 pt-12 md:gap-24 md:pt-18">
      <section className="page-width flex flex-col gap-10">
        <div className="relative flex flex-col gap-6">
          <HeroTicket>
            <SampleTicket />
          </HeroTicket>
          <p className="font-mono text-xs font-semibold tracking-[0.15em] text-brand-ink uppercase">
            Concerts · Movies · Buses · Seminars
          </p>
          <h1
            className={`font-display text-hero font-extrabold tracking-tight ${styles.title}`}
          >
            <span className={`block ${styles.line}`}>Every seat, </span>
            <span className={`block ${styles.line}`}>a story.</span>
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-xl text-lg text-ink-muted md:text-xl">
              Pick a seat on the map. We keep it for {rules.holdMinutes}{" "}
              minutes. Pay with bKash and carry the ticket on your phone.
            </p>
            <Link href="/events" className={buttonStyles("primary", "large")}>
              <Search size={20} aria-hidden />
              Find an event
            </Link>
          </div>
        </div>
        <div
          className={`grid items-center gap-8 rounded-card bg-brand p-4 text-on-brand md:p-10 lg:grid-cols-2 xl:p-14 ${styles.panel}`}
        >
          <SeatDemo />
          <div className="flex flex-col gap-5 pb-4 lg:pb-0 xl:pl-4">
            <h2 className="font-display text-headline font-bold tracking-tight">
              Tap green. <br />
              It turns orange. <br />
              It’s yours.
            </h2>
            <p className="max-w-lg md:text-lg">
              Nobody else can take it while the ring runs. The map changes by
              itself when other people pick seats.
            </p>
          </div>
        </div>
      </section>

      <HallStory />

      <section aria-label="Event types" className="page-width">
        <TypeLinks />
      </section>

      <div className="page-width">
        <EventShelf
          title="Popular now"
          query="limit=6&sort=popular"
          seeAll="/events?sort=popular"
          empty="New events come soon."
        />
      </div>

      <HowItWorks />

      <SafeTicket />

      <section className="page-width flex flex-col gap-8">
        <h2 className="max-w-3xl font-display text-headline font-bold tracking-tight">
          Colour tells you what happens.
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {colours.map(({ tone, title, text }) => {
            const Icon = toneIcons[tone];
            return (
              <li
                key={tone}
                className={`rise-3d flex flex-col gap-2 rounded-card p-6 ${toneSoft[tone]}`}
              >
                <Icon size={40} aria-hidden className={toneText[tone]} />
                <h3 className="mt-2 text-card font-bold">{title}</h3>
                <p className="text-label">{text}</p>
              </li>
            );
          })}
        </ul>
        <dl className="grid gap-8 border-t border-ink pt-8 md:grid-cols-3">
          {numbers.map(({ value, text }) => (
            <div key={value} className="rise-3d flex flex-col-reverse gap-2">
              <dt>{text}</dt>
              <dd className="font-display text-headline font-bold tracking-tight">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="-mb-16 overflow-hidden bg-accent pt-16 pb-8 text-on-accent md:-mb-24 md:py-24">
        <div className="page-width grid items-center gap-8 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-8">
            <h2 className="font-display text-headline font-bold tracking-tight">
              Your seat is <br />
              still free.
            </h2>
            <Link
              href="/events"
              className="inline-flex h-14 items-center gap-2 rounded-control bg-surface px-6 text-button font-semibold text-ink transition duration-150 hover:bg-surface-raised active:scale-98"
            >
              <Search size={20} aria-hidden />
              Find an event
            </Link>
          </div>
          <SeatField />
        </div>
      </section>
    </div>
  );
}
