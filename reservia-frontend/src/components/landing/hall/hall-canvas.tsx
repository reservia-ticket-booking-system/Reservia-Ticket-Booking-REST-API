"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import { Color } from "three";
import { createHall } from "./create-hall";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const eyeHeight = 1.4;
const stageMiddle = 2.9;

function readTokens(element: HTMLElement) {
  const tokens = getComputedStyle(element);
  return (name: string) =>
    new Color(tokens.getPropertyValue(`--${name}`).trim());
}

function openHall(canvas: HTMLCanvasElement, section: HTMLElement) {
  try {
    return createHall(canvas, readTokens(section));
  } catch {
    return null;
  }
}

export function HallCanvas({ onFail }: { onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isDrawn, setIsDrawn] = useState(false);

  useGSAP(() => {
    const surface = canvas.current;
    const area = surface?.closest("section");
    if (!surface || !area) return;

    const hall = openHall(surface, area);
    if (!hall) {
      onFail();
      return;
    }
    const { view, yourSeat } = hall;

    const size = new ResizeObserver(() => {
      hall.resize();
      setIsDrawn(true);
    });
    size.observe(surface);

    ScrollTrigger.create({
      trigger: area,
      start: "top bottom",
      end: "bottom top",
      onToggle: ({ isActive }) => hall.run(isActive),
    });

    const beats = gsap.utils.toArray<HTMLElement>("[data-beat]", area);
    const walk = gsap.timeline({
      defaults: { ease: "sine.inOut", duration: 1 },
      scrollTrigger: {
        trigger: area,
        start: "top 60%",
        end: "bottom bottom",
        scrub: 0.8,
      },
    });

    walk
      .to(view, { angle: Math.PI * 0.4, distance: 14, height: 6, z: 11 }, 0)
      .to(view, { reveal: 1, duration: 1.3, ease: "none" }, 0.35)
      .to(
        view,
        {
          angle: 0.42,
          distance: 4.4,
          height: 2.7,
          x: yourSeat.position.x,
          y: yourSeat.position.y + 0.9,
          z: yourSeat.position.z,
        },
        1,
      )
      .to(view, { picked: 1, duration: 0.7, ease: "power1.inOut" }, 1.85)
      .to(view, { distance: 3.6, angle: 0.3, duration: 0.9 }, 2.05)
      .to(
        view,
        {
          angle: yourSeat.angle,
          distance: yourSeat.radius,
          height: yourSeat.position.y + eyeHeight - stageMiddle,
          x: 0,
          y: stageMiddle,
          z: 0,
        },
        3,
      )
      .to(view, { crowd: 1, duration: 0.6 }, 3)
      .to(view, { show: 1, duration: 0.9 }, 3.3)
      .to({}, { duration: 0.4 });

    beats.forEach((beat, index) => {
      if (index > 0) {
        walk.fromTo(
          beat,
          { opacity: 0, y: 60, rotateX: -70 },
          { opacity: 1, y: 0, rotateX: 0, duration: 0.3, ease: "power2.out" },
          index + (index === beats.length - 1 ? 0.4 : 0.02),
        );
      }
      if (index < beats.length - 1) {
        walk.to(
          beat,
          { opacity: 0, y: -60, rotateX: 60, duration: 0.25, ease: "power2.in" },
          index + 0.8,
        );
      }
    });

    const mouse = gsap.matchMedia();
    mouse.add("(hover: hover) and (pointer: fine)", () => {
      const glide = { duration: 1.2, ease: "power3.out" };
      const sideways = gsap.quickTo(view, "sideways", glide);
      const upward = gsap.quickTo(view, "upward", glide);
      function look({ clientX, clientY }: PointerEvent) {
        sideways((clientX / window.innerWidth) * 2 - 1);
        upward(1 - (clientY / window.innerHeight) * 2);
      }
      window.addEventListener("pointermove", look, { passive: true });
      return () => window.removeEventListener("pointermove", look);
    });

    return () => {
      size.disconnect();
      hall.dispose();
    };
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={`absolute inset-0 size-full transition-opacity duration-700 ${isDrawn ? "" : "opacity-0"}`}
    />
  );
}
