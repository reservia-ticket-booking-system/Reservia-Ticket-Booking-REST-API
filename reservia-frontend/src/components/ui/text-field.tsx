import { OctagonX, type LucideIcon } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  icon?: LucideIcon;
  hint?: string;
  error?: string;
  end?: ReactNode;
};

export function TextField({
  label,
  icon: Icon,
  hint,
  error,
  end,
  id,
  className = "",
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={inputId} className="text-label font-semibold">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={20}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-13 w-full rounded-control border border-line-strong bg-surface text-base text-ink transition-colors duration-150 placeholder:text-ink-muted disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger ${Icon ? "pl-12" : "pl-4"} ${end ? "pr-14" : "pr-4"}`}
          {...props}
        />
        {end && (
          <div className="absolute inset-y-0 right-0.5 flex items-center">
            {end}
          </div>
        )}
      </div>
      {message && (
        <p
          id={messageId}
          className={`flex items-start gap-1.5 text-label ${error ? "text-danger" : "text-ink-muted"}`}
        >
          {error && (
            <OctagonX size={16} aria-hidden className="mt-0.5 shrink-0" />
          )}
          {message}
        </p>
      )}
    </div>
  );
}
