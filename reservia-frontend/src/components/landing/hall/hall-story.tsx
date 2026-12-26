import Image from "next/image";
import { rules } from "@/lib/rules";
import { HallStage } from "./hall-stage";
import lightsOn from "./lights-on.webp";

const beats = [
  { title: "Walk in.", text: "The lights are low and the hall is yours." },
  {
    title: "Green is free.",
    text: "Grey is taken. The map changes while you look.",
  },
  {
    title: "This one is yours.",
    text: `It waits ${rules.holdMinutes} minutes for you. Nobody else can take it.`,
  },
  { title: "Lights on.", text: "Sit down. The show starts." },
];

export function HallStory() {
  return (
    <HallStage
      label="From the door to your seat"
      picture={
        <Image
          src={lightsOn}
          alt=""
          fill
          sizes="max(100vw, 178vh)"
          className="object-cover object-top"
        />
      }
    >
      <ol className="page-width grid gap-8 pt-6 pb-16 perspective-[900px] sm:grid-cols-2 lg:grid-cols-4 group-data-live/hall:absolute group-data-live/hall:inset-x-0 group-data-live/hall:bottom-0 group-data-live/hall:h-64 group-data-live/hall:py-0">
        {beats.map(({ title, text }, index) => (
          <li
            key={title}
            data-beat
            className={`flex flex-col gap-3 group-data-live/hall:absolute group-data-live/hall:inset-x-4 group-data-live/hall:bottom-10 group-data-live/hall:pr-20 md:group-data-live/hall:inset-x-16 md:group-data-live/hall:bottom-14 ${index > 0 ? "group-data-live/hall:opacity-0" : ""}`}
          >
            <h2 className="font-display text-title font-bold tracking-tight group-data-live/hall:text-headline">
              {title}
            </h2>
            <p className="max-w-md text-lg text-ink-muted group-data-live/hall:text-ink">{text}</p>
          </li>
        ))}
      </ol>
    </HallStage>
  );
}
