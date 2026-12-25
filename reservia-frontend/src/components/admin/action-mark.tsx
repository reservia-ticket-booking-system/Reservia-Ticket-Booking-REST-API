import {
  CircleCheck,
  OctagonX,
  Pencil,
  Plus,
  QrCode,
  Trash2,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { toneText, type Tone } from "@/components/ui/tone";
import type { AuditAction } from "@/lib/api/types";
import { actionNames } from "@/lib/audit-names";

const looks: Record<AuditAction, { tone: Tone; icon: LucideIcon }> = {
  CREATE: { tone: "success", icon: Plus },
  UPDATE: { tone: "brand", icon: Pencil },
  DELETE: { tone: "danger", icon: Trash2 },
  CONFIRM: { tone: "success", icon: CircleCheck },
  REJECT: { tone: "danger", icon: OctagonX },
  CANCEL: { tone: "danger", icon: X },
  REFUND: { tone: "warning", icon: Undo2 },
  CHECK_IN: { tone: "success", icon: QrCode },
};

export function ActionIcon({ action }: { action: AuditAction }) {
  const { tone, icon: Icon } = looks[action];
  return (
    <Icon size={20} aria-hidden className={`shrink-0 ${toneText[tone]}`} />
  );
}

export function ActionMark({ action }: { action: AuditAction }) {
  return (
    <span className="flex items-center gap-2">
      <ActionIcon action={action} />
      <span
        className={`font-mono text-label font-semibold whitespace-nowrap uppercase ${toneText[looks[action].tone]}`}
      >
        {actionNames[action].name}
      </span>
    </span>
  );
}
