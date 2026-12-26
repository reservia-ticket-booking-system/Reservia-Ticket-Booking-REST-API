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

type SeaStageProps = { picture: ReactNode; children: ReactNode };

export function SeaStage({ picture, children }: SeaStageProps) {
  const section = useRef<HTMLElement>(null);
  const [Canvas, setCanvas] = useState<Canvas | null>(null);

  useEffect(() => {
    const area = section.current;
    if (!area) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visit = new AbortController();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || calm.matches) return;
        observer.disconnect();
        if (!canDraw3d()) return;
        import("./sea-canvas")
          .then(({ SeaCanvas }) => {
            if (visit.signal.aborted || calm.matches) return;
            setCanvas(() => SeaCanvas);
          })
          .catch(() => undefined);
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(area);
    calm.addEventListener("change", () => calm.matches && setCanvas(null), {
      signal: visit.signal,
    });
    return () => {
      visit.abort();
      observer.disconnect();
    };
  }, []);

  return (
    <section
      ref={section}
      data-live={Canvas ? "" : undefined}
      className="group/sea relative -mb-16 flex min-h-svh flex-col overflow-hidden bg-accent pt-28 pb-8 text-on-accent md:-mb-24 md:pb-24 lg:justify-center"
    >
      {Canvas && (
        <>
          <Canvas onFail={() => setCanvas(null)} />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-accent via-accent/35 via-40% to-transparent to-60% lg:bg-linear-to-r" />
        </>
      )}
      <div className="pointer-events-none relative page-width grid items-center gap-8 lg:grid-cols-2">
        {children}
        <div className="group-data-live/sea:hidden">{picture}</div>
      </div>
    </section>
  );
}
