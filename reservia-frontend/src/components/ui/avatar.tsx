import { initials } from "@/lib/user";

type AvatarProps = { name: string; size?: "medium" | "large" };

export function Avatar({ name, size = "medium" }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-accent font-bold text-on-accent ${size === "large" ? "size-18 text-2xl" : "size-11 text-button"}`}
    >
      {initials(name)}
    </span>
  );
}
