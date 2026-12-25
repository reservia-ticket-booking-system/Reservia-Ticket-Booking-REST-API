import {
  BusFront,
  Film,
  Music,
  Presentation,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import type { EventType } from "@/lib/api/types";

export const eventTypes: Record<
  EventType,
  { name: string; icon: LucideIcon; color: string; front: string }
> = {
  concert: {
    name: "Concert",
    icon: Music,
    color: "bg-type-concert",
    front: "Stage",
  },
  movie: {
    name: "Movie",
    icon: Film,
    color: "bg-type-movie",
    front: "Screen",
  },
  bus: { name: "Bus", icon: BusFront, color: "bg-type-bus", front: "Front" },
  seminar: {
    name: "Seminar",
    icon: Presentation,
    color: "bg-type-seminar",
    front: "Stage",
  },
  other: {
    name: "Other",
    icon: Ticket,
    color: "bg-type-other",
    front: "Front",
  },
};
