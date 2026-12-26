"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { Picture } from "@/components/picture/picture";
import type { PictureName } from "@/components/picture/stage";

const pictures: Record<string, PictureName> = {
  about: "seats",
  faq: "question",
  contact: "letter",
  terms: "papers",
  privacy: "lock",
  refund: "coins",
};

export function InfoPicture({ className = "" }: { className?: string }) {
  const name = pictures[useSelectedLayoutSegment() ?? ""];
  if (!name) return null;

  return (
    <div
      data-picture-card
      className={`overflow-hidden rounded-card bg-accent/12 ${className}`}
    >
      <Picture key={name} name={name} instead={null} className="size-full" />
    </div>
  );
}
