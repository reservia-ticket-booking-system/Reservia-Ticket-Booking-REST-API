import {
  BusFront,
  Film,
  Music,
  Presentation,
  Ticket,
  type LucideIcon,
} from "lucide-react";

export type EventType = "concert" | "movie" | "bus" | "seminar" | "other";

export const eventTypes: Record<
  EventType,
  { name: string; icon: LucideIcon; color: string }
> = {
  concert: { name: "Concert", icon: Music, color: "bg-type-concert" },
  movie: { name: "Movie", icon: Film, color: "bg-type-movie" },
  bus: { name: "Bus", icon: BusFront, color: "bg-type-bus" },
  seminar: { name: "Seminar", icon: Presentation, color: "bg-type-seminar" },
  other: { name: "Other", icon: Ticket, color: "bg-type-other" },
};
