import "server-only";
import type { AuditLog } from "./api/types";
import { recordName } from "./audit-names";
import { listChanges } from "./audit-values";
import { formatMoment } from "./format";
import { callAsUser } from "./session";

export async function getAuditLogs(query: string) {
  const { data, meta } = await callAsUser<AuditLog[]>(`/audit-logs?${query}`);
  const logs = data.map((log) => ({
    id: log.id,
    action: log.action,
    kind: log.entityName,
    recordId: /^\d+$/.test(log.entityId) ? log.entityId : null,
    record: recordName(log.entityName, log.entityId),
    person: log.user && { id: log.user.id, name: log.user.name },
    ip: log.ipAddress?.replace(/^::ffff:/, "") ?? "No address",
    when: formatMoment(log.createdAt),
    changes: listChanges(log.oldValues, log.newValues),
  }));
  return { logs, meta };
}

export type ShownLog = Awaited<ReturnType<typeof getAuditLogs>>["logs"][number];
