import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { toneText, type Tone } from "@/components/ui/tone";
import { Picture } from "@/components/picture/picture";
import type { PictureName } from "@/components/picture/stage";

type ProfileCardProps = {
  number: number;
  tone: Tone;
  title: string;
  icon: LucideIcon;
  picture: PictureName;
  isWide?: boolean;
  children: ReactNode;
};

export function ProfileCard({
  number,
  tone,
  title,
  icon: Icon,
  picture,
  isWide = false,
  children,
}: ProfileCardProps) {
  return (
    <section
      data-picture-card
      className={`rise-3d flex flex-col gap-5 rounded-card bg-surface p-5 shadow-card md:p-6 ${isWide ? "lg:col-span-2" : ""}`}
    >
      <div className="flex items-center justify-between">
        <span
          aria-hidden
          className={`font-display text-headline leading-none font-bold ${toneText[tone]}`}
        >
          {number}
        </span>
        <h2>
          <Badge tone={tone} icon={Icon}>
            {title}
          </Badge>
        </h2>
      </div>
      <div
        className={`flex flex-col gap-5 ${isWide ? "lg:flex-row lg:items-center lg:gap-8" : ""}`}
      >
        <Picture
          name={picture}
          instead={<Icon size={64} className={toneText[tone]} />}
          className={`h-48 shrink-0 rounded-card bg-surface-raised md:h-64 ${isWide ? "lg:w-1/2" : ""}`}
        />
        <div data-wakes-picture className="min-w-0 flex-1">
          {children}
        </div>
      </div>
    </section>
  );
}
