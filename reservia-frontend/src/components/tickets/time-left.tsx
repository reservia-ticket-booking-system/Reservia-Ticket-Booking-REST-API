"use client";

import { useCountdown } from "@/components/ui/use-countdown";

export function TimeLeft({ seconds }: { seconds: number }) {
  const left = useCountdown(seconds);
  const parts = [
    { name: "days", value: Math.floor(left / 86_400) },
    { name: "hours", value: Math.floor(left / 3600) % 24 },
    { name: "min", value: Math.floor(left / 60) % 60 },
  ];

  return (
    <dl className="flex gap-3 perspective-[500px]">
      {parts.map(({ name, value }) => (
        <div
          key={name}
          className="flex w-20 flex-col-reverse items-center rounded-control bg-black/25 py-3"
        >
          <dt className="text-label">{name}</dt>
          <dd
            key={value}
            className="font-display text-3xl font-bold tabular-nums motion-safe:animate-flip-in"
          >
            {String(value).padStart(2, "0")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
