import type { Role } from "./api/types";

type Area = { path: RegExp; role: Role | "any"; hasGuests?: boolean };

const areas: Area[] = [
  { path: /^\/admin(\/|$)/, role: "admin" },
  { path: /^\/organizer(\/|$)/, role: "organizer" },
  { path: /^\/(home|bookings|tickets)(\/|$)/, role: "customer" },
  { path: /^\/events\/\d+\/seats\/?$/, role: "customer", hasGuests: true },
  { path: /^\/profile\/?$/, role: "any" },
];

export const homeOf: Record<Role, string> = {
  customer: "/home",
  organizer: "/organizer",
  admin: "/admin",
};

function areaOf(pathname: string) {
  return areas.find((area) => area.path.test(pathname));
}

export function neededRole(pathname: string) {
  return areaOf(pathname)?.role ?? null;
}

export function isOpenToGuests(pathname: string) {
  return areaOf(pathname)?.hasGuests ?? false;
}

export function mayOpen(role: Role, pathname: string) {
  const needed = neededRole(pathname);
  return needed === null || needed === "any" || needed === role;
}

const site = "http://reservia.local";

export function isInnerPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    URL.canParse(path, site) &&
    new URL(path, site).href === site + path
  );
}

export async function nextPageIn(
  searchParams: Promise<{ next?: string | string[] }>,
) {
  const { next } = await searchParams;
  return isInnerPath(next) ? next : undefined;
}

export function pageAfterLogin(role: Role, next: unknown) {
  if (!isInnerPath(next)) return homeOf[role];
  const { pathname } = new URL(next, site);
  return mayOpen(role, pathname) ? next : homeOf[role];
}
