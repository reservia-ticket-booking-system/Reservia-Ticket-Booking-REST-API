import "server-only";
import type { Role, UserRow } from "./api/types";
import { formatDayAndYear } from "./format";
import { callAsUser, getSession } from "./session";

export async function getUsers(query: string) {
  const [{ data, meta }, session] = await Promise.all([
    callAsUser<UserRow[]>(`/users?${query}`),
    getSession(),
  ]);
  const users = data.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    isActive: user.isActive,
    isVerified: user.emailVerifiedAt !== null,
    since: formatDayAndYear(user.createdAt),
    isYou: user.id === session?.userId,
  }));
  return { users, meta };
}

export type ShownUser = Awaited<ReturnType<typeof getUsers>>["users"][number];

export async function countUsers(role: Role) {
  const { meta } = await callAsUser<UserRow[]>(`/users?role=${role}&limit=1`);
  return meta.total;
}
