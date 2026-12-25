export type ButtonVariant =
  | "primary"
  | "secondary"
  | "plain"
  | "danger"
  | "danger-outline";

export type ButtonSize = "medium" | "large" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-ink",
  secondary:
    "border border-line-strong bg-surface text-ink hover:bg-surface-raised",
  plain: "text-brand-ink hover:bg-brand-soft",
  danger: "bg-danger text-on-brand hover:bg-danger/90",
  "danger-outline":
    "border border-danger bg-surface text-danger hover:bg-danger-soft",
};

const sizes: Record<ButtonSize, string> = {
  medium: "h-12 px-5",
  large: "h-14 px-6",
  icon: "size-12",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "medium",
) {
  return `inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-control text-button font-semibold whitespace-nowrap transition duration-150 select-none active:scale-98 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 aria-busy:cursor-progress ${variants[variant]} ${sizes[size]}`;
}
