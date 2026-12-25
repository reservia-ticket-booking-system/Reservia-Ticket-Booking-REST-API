"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Slab } from "@/components/motion/slab";
import { Ring } from "@/components/ui/ring";
import { formatClock } from "@/lib/format";
import { rules } from "@/lib/rules";

const firstSeconds = 6;

function Face({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-white p-4 text-[#16171b]">
      {children}
      <span className="font-mono text-label font-semibold">RSV-7K2M-9QXA</span>
    </div>
  );
}

export function CodeDemo({ codes }: { codes: ReactNode[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [{ turn, left }, setClock] = useState({ turn: 0, left: firstSeconds });
  const codeOn = (side: 0 | 1) =>
    codes[(turn % 2 === side ? turn : Math.max(turn - 1, side)) % codes.length];

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    function tick() {
      if (document.hidden) return;
      setClock((clock) =>
        clock.left > 1
          ? { ...clock, left: clock.left - 1 }
          : { turn: clock.turn + 1, left: rules.codeSeconds },
      );
    }

    const watcher = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry.isIntersecting) timer = setInterval(tick, 1000);
      },
      { threshold: 0.5 },
    );
    if (box.current) watcher.observe(box.current);
    return () => {
      clearInterval(timer);
      watcher.disconnect();
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden
      className="flex flex-wrap items-center justify-center gap-x-14 gap-y-8 rounded-card bg-success-soft px-4 py-12 perspective-[1100px] md:py-14"
    >
      <div className="rotate-x-10 -rotate-y-18 transform-3d">
        <div
          style={{ transform: `rotateY(${turn * 180}deg)` }}
          className="transition-transform duration-1000 ease-in-out transform-3d"
        >
          <Slab
            front={<Face>{codeOn(0)}</Face>}
            back={<Face>{codeOn(1)}</Face>}
            edge="bg-success"
            className="h-70 w-58"
          />
        </div>
      </div>
      <Ring share={left / rules.codeSeconds} className="size-28 text-success">
        <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
          {formatClock(left).replace(/^0/, "")}
        </span>
      </Ring>
    </div>
  );
}
