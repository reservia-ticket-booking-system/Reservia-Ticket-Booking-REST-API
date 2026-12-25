import type { CurrentUser, Role } from "./user";

export const sampleUsers: Record<Role, CurrentUser> = {
  customer: { name: "Nadia Rahman", role: "customer" },
  organizer: { name: "Tanvir Alam", role: "organizer" },
  admin: { name: "Sadia Karim", role: "admin" },
};
