import type { Role } from "./api/types";

export const roleNames: Record<Role, string> = {
  customer: "Customer",
  organizer: "Organizer",
  admin: "Admin",
};

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => [...word][0] ?? "").join("").toUpperCase();
}
