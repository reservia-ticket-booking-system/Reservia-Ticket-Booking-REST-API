"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { canDraw3d } from "@/lib/can-draw-3d";
import type { PictureName } from "./stage/stage";

type PictureProps = {
  name: PictureName;
  person?: { name: string; role: string };
  instead: ReactNode;
  className?: string;
};

const nobody = { name: "", role: "" };

let canDraw: boolean | undefined;

export function Picture({
  name,
  person = nobody,
  instead,
  className = "",
}: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isDrawn, setDrawn] = useState(false);
  const { name: personName, role } = person;

  useEffect(() => {
    let isGone = false;
    let leave: (() => void) | undefined;

    async function open() {
      canDraw ??= canDraw3d();
      if (!canDraw) return;
      const { openView } = await import("./stage/stage");
      if (isGone || !canvas.current) return;
      leave = await openView(
        canvas.current,
        name,
        { name: personName, role },
        () => setDrawn(true),
      );
      if (isGone) leave();
    }

    open().catch(() => null);
    return () => {
      isGone = true;
      leave?.();
    };
  }, [name, personName, role]);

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
