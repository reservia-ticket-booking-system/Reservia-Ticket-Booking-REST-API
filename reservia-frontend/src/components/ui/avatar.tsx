import { initials } from "@/lib/user";

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-button font-bold text-on-accent"
    >
      {initials(name)}
    </span>
  );
}
