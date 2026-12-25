import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps } from "react";

type SelectFieldProps = ComponentProps<"select"> & { label: string };

export function SelectField({
  label,
  className = "",
  children,
  ...props
}: SelectFieldProps) {
  const id = useId();

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className="h-13 w-full cursor-pointer appearance-none rounded-control border border-line-strong bg-surface pr-11 pl-4 text-base text-ink"
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={20}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        />
      </div>
    </div>
  );
}
