"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { makeQrReader } from "@/lib/qr-reader";

export type CameraState =
  | "off"
  | "starting"
  | "on"
  | "refused"
  | "notSafe"
  | "noCamera"
  | "noReader";

const pauseBetweenLooks = 150;

export function useQrCamera(isPaused: boolean, onCode: (code: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>("off");
  const isOn = state === "starting" || state === "on";

  const tell = useEffectEvent((code: string) => {
    if (!isPaused) onCode(code);
  });

  useEffect(() => {
    if (!isOn) return;
    let isOpen = true;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;

    async function start() {
      if (!window.isSecureContext) return setState("notSafe");

      const read = await makeQrReader().catch(() => null);
      if (!isOpen) return;
      if (!read) return setState("noReader");

      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      const screen = video.current;
      if (!isOpen || !screen) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.getVideoTracks()[0].addEventListener("ended", () => {
        if (isOpen) setState("off");
      });
      screen.srcObject = stream;
      await screen.play();
      setState("on");

      const look = async () => {
        const code = await read(screen).catch(() => null);
        if (!isOpen) return;
        if (code) tell(code);
        timer = setTimeout(look, pauseBetweenLooks);
      };
      void look();
    }

    start().catch((error) => {
      if (!isOpen) return;
      const hasNone =
        error instanceof DOMException && error.name === "NotFoundError";
      setState(hasNone ? "noCamera" : "refused");
    });
    return () => {
      isOpen = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [isOn]);

  return { video, state, start: () => setState("starting") };
}
