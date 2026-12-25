import type { Role } from "./api/types";

const areas: { path: RegExp; role: Role | "any" }[] = [
  { path: /^\/admin(\/|$)/, role: "admin" },
  { path: /^\/organizer(\/|$)/, role: "organizer" },
  { path: /^\/(home|bookings|tickets)(\/|$)/, role: "customer" },
  { path: /^\/events\/\d+\/seats\/?$/, role: "customer" },
  { path: /^\/profile\/?$/, role: "any" },
];

export const homeOf: Record<Role, string> = {
  customer: "/home",
  organizer: "/organizer",
  admin: "/admin",
};

export function neededRole(pathname: string) {
  return areas.find((area) => area.path.test(pathname))?.role ?? null;
}

export function mayOpen(role: Role, pathname: string) {
  const needed = neededRole(pathname);
  return needed === null || needed === "any" || needed === role;
}

export function isInnerPath(path: unknown): path is string {
  return typeof path === "string" && /^\/(?![/\\])/.test(path);
}

export function pageAfterLogin(role: Role, next: unknown) {
  if (!isInnerPath(next)) return homeOf[role];
  const { pathname } = new URL(next, "http://reservia.local");
  return mayOpen(role, pathname) ? next : homeOf[role];
}
