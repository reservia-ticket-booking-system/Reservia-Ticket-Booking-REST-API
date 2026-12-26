"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { placeSlide, wrap } from "./layout";

gsap.registerPlugin(useGSAP, Draggable, InertiaPlugin);

const secondsPerSlide = 5;
const justDragged = 0.15;

type Slide = { id: number; name: string; card: ReactNode };

type SlideshowProps = {
  label: string;
  slides: Slide[];
  playsItself?: boolean;
};

type Controls = {
  step: (by: number) => number;
  rest: () => void;
  wasDragged: () => boolean;
};

export function Slideshow({
  label,
  slides,
  playsItself = false,
}: SlideshowProps) {
  const root = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const isStopped = useRef(false);
  const controls = useRef<Controls | null>(null);
  const [current, setCurrent] = useState(0);
  const [asked, setAsked] = useState<number | null>(null);
  const [isPaused, setPaused] = useState(false);
  const count = slides.length;

  useGSAP(
    () => {
      const area = root.current;
      const stage = area?.querySelector<HTMLElement>("[data-stage]");
      if (!area || !stage) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-slide]", area);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
      const canHover = window.matchMedia("(hover: hover)");
      const visit = new AbortController();
      const { signal } = visit;
      const place = { at: position.current };
      let heading = Math.round(place.at);
      let isSeen = false;
      let isHeld = false;

      function lay() {
        position.current = place.at;
        cards.forEach((card, index) => {
          const { transform, opacity, zIndex, veil } = placeSlide(
            index,
            place.at,
            count,
          );
          card.style.transform = transform;
          card.style.opacity = String(opacity);
          card.style.zIndex = String(zIndex);
          card.style.setProperty("--veil", String(veil));
        });
        setCurrent(wrap(Math.round(place.at), count));
      }

      const clock = gsap.fromTo(
        area.querySelector("[data-clock]"),
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: secondsPerSlide,
          ease: "none",
          paused: true,
          onComplete: () => go(Math.round(place.at) + 1),
        },
      );

      function rest() {
        const mayPlay =
          playsItself &&
          isSeen &&
          !isHeld &&
          !isStopped.current &&
          !calm.matches &&
          !area?.querySelector(":focus-visible");
        clock.paused(!mayPlay);
      }

      function go(target: number) {
        heading = target;
        gsap.to(place, {
          at: target,
          duration: calm.matches ? 0 : 0.9,
          ease: "power3.out",
          overwrite: true,
          onUpdate: lay,
          onComplete: lay,
        });
        clock.restart();
        rest();
      }

      const handle = document.createElement("div");
      let pressedAt = 0;
      const slideWidth = () => cards[0].offsetWidth * 0.64;
      function follow(this: Draggable) {
        place.at = pressedAt - this.x / slideWidth();
        heading = Math.round(place.at);
        lay();
      }
      const [drag] = Draggable.create(handle, {
        trigger: stage,
        type: "x",
        inertia: true,
        zIndexBoost: false,
        cursor: "grab",
        activeCursor: "grabbing",
        maxDuration: 0.8,
        minDuration: 0.3,
        snap: {
          x: (end) => {
            const target = Math.round(pressedAt - end / slideWidth());
            return (pressedAt - target) * slideWidth();
          },
        },
        onPress() {
          gsap.killTweensOf(place);
          gsap.set(handle, { x: 0 });
          this.update();
          pressedAt = place.at;
          isHeld = true;
          rest();
        },
        onDrag: follow,
        onThrowUpdate: follow,
        onRelease() {
          isHeld = canHover.matches && stage.matches(":hover");
          if (!this.isThrowing) go(Math.round(place.at));
        },
        onThrowComplete: () => go(Math.round(place.at)),
      });

      const watcher = new IntersectionObserver(
        ([entry]) => {
          isSeen = entry.isIntersecting;
          rest();
        },
        { threshold: 0.5 },
      );
      watcher.observe(stage);

      const hold = ({ type, pointerType }: PointerEvent) => {
        if (pointerType !== "mouse") return;
        isHeld = type === "pointerenter";
        rest();
      };
      stage.addEventListener("pointerenter", hold, { signal });
      stage.addEventListener("pointerleave", hold, { signal });
      area.addEventListener("focusin", rest, { signal });
      area.addEventListener("focusout", () => requestAnimationFrame(rest), {
        signal,
      });
      calm.addEventListener("change", rest, { signal });

      controls.current = {
        step: (by) => {
          go(heading + by);
          return wrap(heading, count);
        },
        rest,
        wasDragged: () =>
          drag.isDragging || drag.timeSinceDrag() < justDragged,
      };

      lay();
      return () => {
        visit.abort();
        watcher.disconnect();
        drag.kill();
        gsap.killTweensOf(place);
        controls.current = null;
      };
    },
    { dependencies: [count, playsItself], revertOnUpdate: true },
  );

  function move(by: number) {
    if (controls.current) setAsked(controls.current.step(by));
  }

  function pickSide({ clientX, currentTarget, target }: MouseEvent) {
    const isOnCard = (target as Element).closest("[data-slide]");
    if (isOnCard || controls.current?.wasDragged()) return;
    const { left, width } = currentTarget.getBoundingClientRect();
    const place = (clientX - left) / width;
    if (Math.abs(place - 0.5) > 0.12) {
      move(place > 0.5 ? 1 : -1);
    }
  }

  function togglePause() {
    isStopped.current = !isPaused;
    controls.current?.rest();
    setPaused(!isPaused);
  }

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      className="flex flex-col gap-4"
    >
      <div
        data-stage
        onClick={pickSide}
        className="-mx-4 grid touch-pan-y justify-items-center overflow-hidden px-4 py-6 perspective-[1200px] select-none md:-mx-10 md:px-10"
      >
        {slides.map(({ id, name, card }, index) => {
          const { veil, ...look } = placeSlide(index, 0, count);
          return (
            <div
              key={id}
              data-slide
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}: ${name}`}
              inert={index !== current}
              style={{ ...look, "--veil": veil } as React.CSSProperties}
              className="relative w-[min(76vw,21rem)] [grid-area:1/1] after:pointer-events-none after:absolute after:inset-0 after:rounded-card after:bg-bg after:opacity-(--veil)"
            >
              {card}
            </div>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        {asked !== null && `${asked + 1} of ${count}: ${slides[asked].name}`}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label={`Previous: ${label}`}
          className={buttonStyles("secondary", "icon")}
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        <div aria-hidden className="flex w-28 flex-col items-center gap-2">
          <p className="font-mono text-label font-semibold tabular-nums">
            {current + 1} / {count}
          </p>
          <span
            hidden={!playsItself}
            className="h-1 w-full overflow-hidden rounded-full bg-line motion-reduce:hidden"
          >
            <span
              data-clock
              className="block h-full origin-left scale-x-0 bg-brand"
            />
          </span>
        </div>
        <button
          type="button"
          onClick={() => move(1)}
          aria-label={`Next: ${label}`}
          className={buttonStyles("secondary", "icon")}
        >
          <ChevronRight size={20} aria-hidden />
        </button>
        {playsItself && (
          <button
            type="button"
            onClick={togglePause}
            aria-label={`${isPaused ? "Play" : "Pause"}: ${label}`}
            className={`${buttonStyles("plain", "icon")} motion-reduce:hidden`}
          >
            {isPaused ? (
              <Play size={20} aria-hidden />
            ) : (
              <Pause size={20} aria-hidden />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
