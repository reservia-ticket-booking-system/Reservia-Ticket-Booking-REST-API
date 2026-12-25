import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-card bg-surface p-4 shadow-card md:p-6 ${className}`}
      {...props}
    />
  );
}
