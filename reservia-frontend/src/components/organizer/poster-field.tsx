"use client";

import { ImagePlus, OctagonX, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { rules } from "@/lib/rules";

const allowed = ["image/jpeg", "image/png", "image/webp"];

type PosterFieldProps = {
  file: File | null;
  onPick: (file: File | null) => void;
  savedUrl?: string | null;
  onRemoveSaved?: () => void;
  isRemoving?: boolean;
  error?: string;
};

function usePreview(file: File | null) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(
    null,
  );

  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPreview({ file, url: String(reader.result) });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);

  return preview?.file === file ? preview?.url : undefined;
}

export function PosterField({
  file,
  onPick,
  savedUrl,
  onRemoveSaved,
  isRemoving = false,
  error,
}: PosterFieldProps) {
  const id = useId();
  const [problem, setProblem] = useState("");
  const preview = usePreview(file);
  const shown = preview ?? savedUrl;
  const message = problem || error;

  function pick(picked: File | undefined) {
    if (!picked) return;
    const isWrongKind = !allowed.includes(picked.type);
    const isTooBig = picked.size > rules.posterMegabytes * 1024 * 1024;
    setProblem(
      isWrongKind
        ? "Use a JPG, PNG or WebP picture."
        : isTooBig
          ? `Use a picture up to ${rules.posterMegabytes} MB.`
          : "",
    );
    if (!isWrongKind && !isTooBig) onPick(picked);
  }

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={id}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          pick(event.dataTransfer.files[0]);
        }}
        className="relative flex aspect-4/3 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-card border-2 border-dashed border-line-strong p-4 text-center transition-colors duration-150 hover:bg-surface-raised has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
      >
        <input
          id={id}
          type="file"
          accept={allowed.join(",")}
          aria-label={shown ? "Change the poster" : "Choose a poster"}
          aria-describedby={message ? `${id}-message` : undefined}
          aria-invalid={message ? true : undefined}
          onChange={(event) => {
            pick(event.target.files?.[0]);
            event.target.value = "";
          }}
          className="sr-only"
        />
        {shown ? (
          <>
            <Image
              src={shown}
              alt="Poster"
              fill
              unoptimized={Boolean(preview)}
              sizes="22rem"
              className="object-cover"
            />
            <span className="relative mt-auto rounded-full bg-surface px-4 py-1.5 text-label font-semibold text-ink shadow-card">
              Change
            </span>
          </>
        ) : (
          <>
            <ImagePlus size={40} aria-hidden className="text-ink-muted" />
            <span className="font-semibold">Choose a poster</span>
            <span className="text-label text-ink-muted">
              JPG, PNG or WebP, up to {rules.posterMegabytes} MB
            </span>
          </>
        )}
      </label>
      {message && (
        <p
          id={`${id}-message`}
          role="alert"
          className="flex items-start gap-1.5 text-label text-danger"
        >
          <OctagonX size={16} aria-hidden className="mt-0.5 shrink-0" />
          {message}
        </p>
      )}
      {shown && (
        <Button
          variant="danger-outline"
          loading={isRemoving}
          onClick={() => (file ? onPick(null) : onRemoveSaved?.())}
        >
          <Trash2 size={20} aria-hidden />
          Remove the poster
        </Button>
      )}
    </div>
  );
}
