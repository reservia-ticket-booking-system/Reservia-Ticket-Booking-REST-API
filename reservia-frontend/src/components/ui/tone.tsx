import {
  CircleCheck,
  ClockFading,
  Hand,
  OctagonX,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

export type Tone = "success" | "warning" | "danger" | "neutral" | "brand";

function WaitIcon({ size = 24, ...props }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z" />
      <path d="M10 10.5h4M10 17h4M10.5 10.5c0 2.6 3 3.9 3 6.5M13.5 10.5c0 2.6-3 3.9-3 6.5" />
    </svg>
  );
}

export const toneIcons: Record<Tone, ComponentType<LucideProps>> = {
  success: CircleCheck,
  warning: WaitIcon,
  danger: OctagonX,
  neutral: ClockFading,
  brand: Hand,
};

export const toneText: Record<Tone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-ink-muted",
  brand: "text-brand-ink",
};

export const toneSoft: Record<Tone, string> = {
  success: "bg-success-soft",
  warning: "bg-warning-soft",
  danger: "bg-danger-soft",
  neutral: "bg-neutral-soft",
  brand: "bg-brand-soft",
};
