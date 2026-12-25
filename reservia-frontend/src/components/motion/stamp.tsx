import type { ReactNode } from "react";
import styles from "./event-motion.module.css";

type StampProps = {
  tone?: "danger" | "warning";
  children: ReactNode;
  className?: string;
};

const tones = {
  danger: "border-danger text-danger",
  warning: "border-warning text-warning",
};

export function Stamp({
  tone = "danger",
  children,
  className = "",
}: StampProps) {
  return (
    <span
      className={`inline-block rounded-control border-3 bg-bg px-4 py-1 font-display text-xl font-extrabold tracking-wide whitespace-nowrap uppercase shadow-raised ${tones[tone]} ${styles.stamp} ${className}`}
    >
      {children}
    </span>
  );
}
