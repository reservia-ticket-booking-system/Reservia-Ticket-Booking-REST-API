import type { SeatAvailability } from "@/lib/api/types";
import { SeatLook } from "./seat-look";

const meanings: {
  label: string;
  availability: SeatAvailability;
  isAccessible?: boolean;
}[] = [
  { label: "Available", availability: "Available" },
  { label: "Held by you", availability: "Held by you" },
  { label: "Unavailable", availability: "Unavailable" },
  { label: "Blocked", availability: "Blocked" },
  { label: "Wheelchair", availability: "Available", isAccessible: true },
];

export function SeatLegend({ mine }: { mine: string }) {
  return (
    <ul
      aria-label="What the seats mean"
      className="flex flex-wrap gap-x-4 gap-y-3 text-label"
    >
      {meanings.map(({ label, ...look }) => (
        <li key={label} className="flex items-center gap-2">
          <SeatLook {...look} className="size-5.5" />
          {label === "Held by you" ? mine : label}
        </li>
      ))}
    </ul>
  );
}
