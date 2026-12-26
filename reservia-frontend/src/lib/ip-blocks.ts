import "server-only";
import type { IpBlock, User } from "./api/types";
import { callAsUser } from "./session";
import { timeLeft } from "./times";

async function nameOf(adminId: number) {
  try {
    return (await callAsUser<User>(`/users/${adminId}`)).data.name;
  } catch {
    return "An admin";
  }
}

export async function getIpBlocks() {
  const { data: blocks } = await callAsUser<IpBlock[]>("/security/ip-blocks");
  const adminIds = new Set(
    blocks.map(({ blockedBy }) => blockedBy).filter((by) => by !== "auto"),
  );
  const names = new Map(
    await Promise.all(
      [...adminIds].map(async (id) => [id, await nameOf(id)] as const),
    ),
  );

  return blocks.map(({ ip, reason, blockedBy, expiresAt }) => ({
    ip,
    reason: blockedBy === "auto" ? "Too many tries" : reason,
    blockedBy: blockedBy === "auto" ? "Automatic" : names.get(blockedBy),
    ends: expiresAt ? timeLeft(expiresAt) : "never",
  }));
}

export type ShownBlock = Awaited<ReturnType<typeof getIpBlocks>>[number];
