"use client";

import { Camera, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQrCamera, type CameraState } from "./use-qr-camera";

const hints: Record<CameraState, string> = {
  off: "Start the camera to scan",
  starting: "Starting the camera",
  on: "Hold the code in the frame",
  refused: "The camera is closed. Allow it in the browser, then try again.",
  notSafe:
    "The camera only opens when the address starts with https. Search the ticket number.",
  noCamera: "No camera found. Search the ticket number.",
  noReader:
    "The code reader did not load. Check the internet, then try again.",
};

const corners = [
  "top-0 left-0 border-t-6 border-l-6",
  "top-0 right-0 border-t-6 border-r-6",
  "bottom-0 left-0 border-b-6 border-l-6",
  "right-0 bottom-0 border-r-6 border-b-6",
];

type ScanCameraProps = { isPaused: boolean; onCode: (code: string) => void };

export function ScanCamera({ isPaused, onCode }: ScanCameraProps) {
  const { video, state, start } = useQrCamera(isPaused, onCode);
  const isOn = state === "on";

  return (
    <section
      aria-label="Camera"
      className="relative flex min-h-110 flex-col items-center justify-center gap-6 overflow-hidden rounded-card bg-[#16171b] p-6 text-center text-white"
    >
      <video
        ref={video}
        muted
        playsInline
        aria-hidden
        className={`absolute inset-0 size-full object-cover ${isOn ? "" : "invisible"}`}
      />
      <div aria-hidden className="relative grid size-60 place-items-center">
        {corners.map((corner) => (
          <span key={corner} className={`absolute size-14 ${corner}`} />
        ))}
        {!isOn && (
          <QrCode
            size={88}
            className="text-white/50 motion-safe:animate-float"
          />
        )}
      </div>
      <p
        role="status"
        className={`relative max-w-md text-lg font-semibold ${isOn ? "rounded-full bg-black/60 px-4 py-1" : ""}`}
      >
        {hints[state]}
      </p>
      {!isOn && state !== "notSafe" && (
        <Button
          variant="secondary"
          loading={state === "starting"}
          onClick={start}
          className="relative"
        >
          <Camera size={20} aria-hidden />
          {state === "off" || state === "starting"
            ? "Start camera"
            : "Try again"}
        </Button>
      )}
    </section>
  );
}
