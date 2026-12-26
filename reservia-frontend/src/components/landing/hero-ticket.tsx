"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing.module.css";

const MAX_DEGREES = 16;

export function HeroTicket({ children }: { children: ReactNode }) {
  const ticket = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!mouse.matches) return;

    function follow({ clientX, clientY }: PointerEvent) {
      const x = clientX / window.innerWidth - 0.5;
      const y = clientY / window.innerHeight - 0.5;
      const { style } = ticket.current ?? {};
      style?.setProperty("--tilt-x", `${-y * 2 * MAX_DEGREES}deg`);
      style?.setProperty("--tilt-y", `${x * 2 * MAX_DEGREES}deg`);
    }

    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute top-0 right-2 perspective-[1200px] ${styles.fits}`}
    >
      <div className={`transform-3d ${styles.leave}`}>
        <div className={`transform-3d ${styles.arrive}`}>
          <div ref={ticket} className="tilt">
            <div className="rotate-x-6 -rotate-y-24 rotate-z-6 transform-3d">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
