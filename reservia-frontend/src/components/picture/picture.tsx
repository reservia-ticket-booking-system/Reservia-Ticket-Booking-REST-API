"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { canDraw3d } from "@/lib/can-draw-3d";
import type { Facts } from "./kit";
import type { PictureName } from "./stage";

type PictureProps = {
  name: PictureName;
  facts?: Partial<Facts>;
  instead: ReactNode;
  className?: string;
};

const noFacts: Partial<Facts> = {};

let canDraw: boolean | undefined;

function comesNear(canvas: HTMLCanvasElement, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        resolve();
      },
      { rootMargin: "50% 0px" },
    );
    watcher.observe(canvas);
    signal.addEventListener("abort", () => watcher.disconnect());
  });
}

export function Picture({
  name,
  facts = noFacts,
  instead,
  className = "",
}: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isDrawn, setDrawn] = useState(false);
  const { name: person = "", role = "", share = 0 } = facts;

  useEffect(() => {
    const visit = new AbortController();
    const { signal } = visit;
    let leave: (() => void) | undefined;

    async function open() {
      if (!canvas.current) return;
      await comesNear(canvas.current, signal);
      canDraw ??= canDraw3d();
      if (!canDraw) return;
      const { openView } = await import("./stage");
      if (signal.aborted || !canvas.current) return;
      leave = await openView(
        canvas.current,
        name,
        { name: person, role, share },
        () => setDrawn(true),
      );
      if (signal.aborted) leave();
    }

    open().catch(() => null);
    return () => {
      visit.abort();
      leave?.();
    };
  }, [name, person, role, share]);

  return (
    <div aria-hidden className={`relative overflow-hidden ${className}`}>
      <div
        className={`absolute inset-0 grid place-items-center transition-opacity duration-280 ${isDrawn ? "opacity-0" : ""}`}
      >
        {instead}
      </div>
      <canvas
        ref={canvas}
        className={`absolute inset-0 size-full font-display transition-opacity duration-280 ${isDrawn ? "" : "opacity-0"}`}
      />
    </div>
  );
}
