import type { LucideIcon } from "lucide-react";

export function NavIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <Icon
      size={20}
      aria-hidden
      className="shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-y-35"
    />
  );
}
