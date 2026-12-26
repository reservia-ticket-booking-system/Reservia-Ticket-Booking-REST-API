import { Music } from "lucide-react";
import { Slab } from "@/components/motion/slab";
import { QrCode } from "@/components/tickets/qr-code";
import styles from "./landing.module.css";

const facts = [
  { name: "Seat", value: "C7" },
  { name: "Row", value: "C" },
  { name: "Start", value: "8 PM" },
];

function Front() {
  return (
    <div className="flex h-full flex-col bg-surface text-ink">
      <div className="relative flex flex-1 flex-col justify-end overflow-hidden bg-type-concert p-4 text-white">
        <span className="absolute inset-0 bg-linear-to-t from-black/45 to-black/10" />
        <Music
          size={110}
          className="absolute -top-3 -right-5 rotate-12 text-white/35"
        />
        <span className="relative font-display text-xl leading-6 font-bold">
          Night Frequencies Live
        </span>
      </div>
      <div className="flex justify-between px-4 pt-3 pb-4">
        {facts.map(({ name, value }) => (
          <span key={name} className="flex flex-col">
            <span className="text-xs text-ink-muted">{name}</span>
            <span className="font-display text-lg leading-6 font-bold">
              {value}
            </span>
          </span>
        ))}
      </div>
      <span className="mx-5 border-t-2 border-dashed border-line-strong" />
      <div className="grid h-36 place-items-center">
        <QrCode
          text="RESERVIA SAMPLE"
          label="Sample code"
          className="size-28"
        />
      </div>
    </div>
  );
}

function Back() {
  return (
    <div className="flex h-full flex-col justify-between bg-brand p-5 text-on-brand">
      <span className="font-display text-3xl leading-8 font-extrabold">
        Every seat, a story.
      </span>
      <span className="font-mono text-xs font-semibold tracking-[0.15em] uppercase">
        Reservia
      </span>
    </div>
  );
}

export function SampleTicket() {
  return (
    <Slab
      front={<Front />}
      back={<Back />}
      edge="bg-brand-ink"
      shape={styles.notched}
      className="h-95 w-58"
    />
  );
}
