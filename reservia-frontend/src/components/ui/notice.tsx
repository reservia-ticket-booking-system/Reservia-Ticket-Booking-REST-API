import type { LucideProps } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { toneIcons, toneSoft, toneText, type Tone } from "./tone";

type NoticeProps = {
  tone: Tone;
  title: string;
  icon?: ComponentType<LucideProps>;
  children?: ReactNode;
  action?: ReactNode;
  urgent?: boolean;
};

export function Notice({
  tone,
  title,
  icon,
  children,
  action,
  urgent,
}: NoticeProps) {
  const Icon = icon ?? toneIcons[tone];

  return (
    <div
      role={urgent ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card p-4 ${toneSoft[tone]}`}
    >
      <Icon size={24} aria-hidden className={`shrink-0 ${toneText[tone]}`} />
      <div className="min-w-48 flex-1 text-label">
        <p className="text-button font-semibold">{title}</p>
        {children && <div className="mt-0.5">{children}</div>}
      </div>
      {action}
    </div>
  );
}
