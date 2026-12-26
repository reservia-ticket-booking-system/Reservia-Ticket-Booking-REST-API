"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef, useState } from "react";
import { Color } from "three";
import { createSea } from "./create-sea";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

function readTokens(name: string) {
  const tokens = getComputedStyle(document.documentElement);
  return new Color(tokens.getPropertyValue(`--${name}`).trim());
}

function openSea(canvas: HTMLCanvasElement) {
  try {
    return createSea(canvas, readTokens);
  } catch {
    return null;
  }
}

export function SeaCanvas({ onFail }: { onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isDrawn, setIsDrawn] = useState(false);

  useGSAP((_, contextSafe) => {
    const surface = canvas.current;
    const area = surface?.closest("section");
    if (!surface || !area || !contextSafe) return;

    const sea = openSea(surface);
    if (!sea) {
      onFail();
      return;
    }
    const { view, pointer } = sea;
    const visit = new AbortController();
    const { signal } = visit;

    const size = new ResizeObserver(() => {
      sea.resize();
      setIsDrawn(true);
    });
    size.observe(surface);
    const page = new ResizeObserver(() => ScrollTrigger.refresh());
    page.observe(document.body);
    const theme = new MutationObserver(() => sea.paint(readTokens));
    theme.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });

    ScrollTrigger.create({
      trigger: area,
      start: "top bottom",
      end: "bottom top",
      onToggle: ({ isActive }) => sea.run(isActive),
    });

    const dive = gsap.timeline({
      defaults: { ease: "sine.inOut", duration: 1 },
      scrollTrigger: {
        trigger: area,
        start: "top bottom",
        end: "bottom bottom",
        scrub: 0.8,
      },
    });
    dive
      .to(view, { risen: 1, duration: 0.75, ease: "none" }, 0.05)
      .to(view, { angle: Math.PI + 0.52, ease: "power1.inOut" }, 0)
      .to(view, { height: 3.5, ease: "power2.inOut" }, 0)
      .to(view, { distance: 7.4, ease: "power2.in" }, 0)
      .to(view, { lookAt: 1.15 }, 0)
      .to(view, { yours: 1, duration: 0.45, ease: "back.out(1.5)" }, 0.55);

    const words = area.querySelector("h2");
    const isAhead =
      area.getBoundingClientRect().top > window.innerHeight * 0.8;
    if (words && isAhead) {
      const { chars } = SplitText.create(words, { type: "words,chars" });
      dive.from(
        chars,
        {
          opacity: 0,
          yPercent: 60,
          rotateX: -95,
          transformPerspective: 600,
          transformOrigin: "50% 100% -20px",
          duration: 0.3,
          stagger: 0.016,
          ease: "power2.out",
        },
        0.4,
      );
    }

    const glide = { duration: 0.6, ease: "power3.out" };
    const toX = gsap.quickTo(pointer, "x", glide);
    const toZ = gsap.quickTo(pointer, "z", glide);
    const toStrength = gsap.quickTo(pointer, "strength", glide);
    const sideways = gsap.quickTo(view, "sideways", { ...glide, duration: 1.2 });
    const upward = gsap.quickTo(view, "upward", { ...glide, duration: 1.2 });

    function spotOf({ clientX, clientY }: PointerEvent) {
      const box = surface!.getBoundingClientRect();
      const x = ((clientX - box.left) / box.width) * 2 - 1;
      const y = 1 - ((clientY - box.top) / box.height) * 2;
      return { x, y, found: sea!.find(x, y) };
    }

    area.addEventListener(
      "pointermove",
      (event) => {
        const { x, y, found } = spotOf(event);
        sideways(x);
        upward(y);
        if (!found) return;
        toX(found.x);
        toZ(found.z);
        toStrength(1);
      },
      { passive: true, signal },
    );
    area.addEventListener("pointerleave", () => toStrength(0), { signal });
    area.addEventListener("pointercancel", () => toStrength(0), { signal });
    area.addEventListener(
      "pointerdown",
      (event) => {
        const { found } = spotOf(event);
        if (found) sea.splash(found.x, found.z);
      },
      { passive: true, signal },
    );

    const hop = contextSafe(() => {
      if (gsap.isTweening(view)) return;
      sea.splash(0, 0);
      gsap.fromTo(
        view,
        { hop: 0 },
        { hop: 1, duration: 1.1, ease: "power2.inOut" },
      );
    });
    const link = area.querySelector("a");
    link?.addEventListener("pointerenter", hop, { signal });
    link?.addEventListener("focus", hop, { signal });

    return () => {
      visit.abort();
      size.disconnect();
      page.disconnect();
      theme.disconnect();
      sea.dispose();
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
