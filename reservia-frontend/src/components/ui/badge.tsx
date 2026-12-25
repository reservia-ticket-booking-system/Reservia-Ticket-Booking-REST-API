import type { ReactNode } from "react";
import { toneIcons, toneSoft, toneText, type Tone } from "./tone";

type BadgeProps = {
  tone: Tone;
  children: ReactNode;
};

export function Badge({ tone, children }: BadgeProps) {
  const Icon = toneIcons[tone];

  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full py-1 pr-3 pl-2 text-label font-semibold whitespace-nowrap ${toneSoft[tone]} ${toneText[tone]}`}
    >
      <Icon size={16} />
      {children}
    </span>
  );
}
