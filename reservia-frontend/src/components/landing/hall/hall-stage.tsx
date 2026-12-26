"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { canDraw3d } from "@/lib/can-draw-3d";

type Canvas = ComponentType<{ onFail: () => void }>;

type HallStageProps = {
  label: string;
  picture: ReactNode;
  children: ReactNode;
};

export function HallStage({ label, picture, children }: HallStageProps) {
  const section = useRef<HTMLElement>(null);
  const [Canvas, setCanvas] = useState<Canvas | null>(null);

  useEffect(() => {
    const area = section.current;
    if (!area) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visit = new AbortController();
    const { signal } = visit;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || calm.matches) return;
        observer.disconnect();
        if (!canDraw3d()) return;
        import("./hall-canvas")
          .then(({ HallCanvas }) => {
            if (signal.aborted) return;
            const openWhenAhead = () => {
              const { top } = area.getBoundingClientRect();
              if (top < window.innerHeight / 2 || calm.matches) return;
              window.removeEventListener("scroll", openWhenAhead);
              setCanvas(() => HallCanvas);
            };
            window.addEventListener("scroll", openWhenAhead, {
              passive: true,
              signal,
            });
            openWhenAhead();
          })
          .catch(() => undefined);
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(area);

    const rest = () => calm.matches && setCanvas(null);
    calm.addEventListener("change", rest, { signal });
    return () => {
      visit.abort();
      observer.disconnect();
    };
  }, []);

  return (
    <section
      ref={section}
      aria-label={label}
      data-theme="dark"
      data-live={Canvas ? "" : undefined}
      className="group/hall relative bg-bg text-ink data-live:h-[420svh]"
    >
      <div className="relative flex min-h-svh flex-col overflow-hidden group-data-live/hall:sticky group-data-live/hall:top-0 group-data-live/hall:h-svh">
        <div className="relative min-h-80 flex-1">
          {picture}
          {Canvas && <Canvas onFail={() => setCanvas(null)} />}
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-bg to-transparent" />
        </div>
        {children}
      </div>
    </section>
  );
}
