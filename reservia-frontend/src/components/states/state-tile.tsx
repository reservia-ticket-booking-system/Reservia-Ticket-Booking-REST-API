import type { LucideProps } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { toneIcons, toneSoft, toneText, type Tone } from "@/components/ui/tone";

type StateTileProps = {
  tone: Tone;
  title: string;
  text?: ReactNode;
  icon?: ComponentType<LucideProps>;
  children?: ReactNode;
  heading?: "h1" | "h2";
  className?: string;
};

export function StateTile({
  tone,
  title,
  text,
  icon,
  children,
  heading: Heading = "h2",
  className = "",
}: StateTileProps) {
  const Icon = icon ?? toneIcons[tone];

  return (
    <section
      className={`flex flex-col items-center gap-4 rounded-card px-6 py-12 text-center ${toneSoft[tone]} ${className}`}
    >
      <Icon
        size={Heading === "h1" ? 96 : 64}
        aria-hidden
        className={`motion-safe:animate-flip-in ${toneText[tone]}`}
      />
      <Heading
        className={
          Heading === "h1"
            ? "font-display text-title font-bold"
            : "text-section font-semibold"
        }
      >
        {title}
      </Heading>
      {text && <p className="max-w-md">{text}</p>}
      {children && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {children}
        </div>
      )}
    </section>
  );
}
