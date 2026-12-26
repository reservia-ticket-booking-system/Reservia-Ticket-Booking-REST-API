import type { ComponentProps } from "react";

type SwitchProps = Omit<ComponentProps<"input">, "type"> & {
  label: string;
  hideLabel?: boolean;
};

export function Switch({
  label,
  hideLabel = false,
  className = "",
  ...props
}: SwitchProps) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-between gap-4 ${className}`}
    >
      <span className={hideLabel ? "sr-only" : ""}>{label}</span>
      <input
        type="checkbox"
        role="switch"
        className="relative h-8 w-13 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors duration-150 after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:shadow-card after:transition-transform after:duration-280 checked:bg-success checked:after:translate-x-5 aria-busy:cursor-progress aria-busy:opacity-70"
        {...props}
      />
    </label>
  );
}
