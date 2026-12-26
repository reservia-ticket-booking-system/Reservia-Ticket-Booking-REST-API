"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

const MAX_DEGREES = 8;

type TiltCardProps = {
  children: ReactNode;
  className?: string;
};

export function TiltCard({ children, className = "" }: TiltCardProps) {
  const card = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.current?.style.setProperty("--tilt-x", `${-y * 2 * MAX_DEGREES}deg`);
    card.current?.style.setProperty("--tilt-y", `${x * 2 * MAX_DEGREES}deg`);
  }

  function reset() {
    card.current?.style.removeProperty("--tilt-x");
    card.current?.style.removeProperty("--tilt-y");
  }

  return (
    <div
      onPointerMove={tilt}
      onPointerLeave={reset}
      className="group h-full perspective-[1000px]"
    >
      <div
        ref={card}
        className={`tilt relative h-full rounded-card bg-surface shadow-card before:pointer-events-none before:absolute before:inset-0 before:rounded-card before:opacity-0 before:shadow-raised before:transition-opacity before:duration-280 group-hover:[--tilt-lift:-4px] group-hover:before:opacity-100 group-has-focus-visible:[--tilt-lift:-4px] group-has-focus-visible:[--tilt-y:-8deg] group-has-focus-visible:before:opacity-100 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
