import type { ReactNode } from "react";

const radius = 15;
const around = 2 * Math.PI * radius;

type RingProps = { share: number; className?: string; children?: ReactNode };

export function Ring({ share, className = "size-9", children }: RingProps) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg
        viewBox="0 0 36 36"
        aria-hidden
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle
          cx={18}
          cy={18}
          r={radius}
          fill="none"
          strokeWidth={4}
          className="stroke-current opacity-20"
        />
        <circle
          cx={18}
          cy={18}
          r={radius}
          fill="none"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={around}
          strokeDashoffset={around * (1 - Math.min(1, share))}
          className="stroke-current transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      {children}
    </span>
  );
}
