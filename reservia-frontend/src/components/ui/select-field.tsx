import { ChevronDown, OctagonX } from "lucide-react";
import { useId, type ComponentProps } from "react";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  error?: string;
};

export function SelectField({
  label,
  error,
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
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-message` : undefined}
          className="h-13 w-full cursor-pointer appearance-none truncate rounded-control border border-line-strong bg-surface pr-11 pl-4 text-base text-ink disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger"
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
      {error && (
        <p
          id={`${id}-message`}
          className="flex items-start gap-1.5 text-label text-danger"
        >
          <OctagonX size={16} aria-hidden className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
