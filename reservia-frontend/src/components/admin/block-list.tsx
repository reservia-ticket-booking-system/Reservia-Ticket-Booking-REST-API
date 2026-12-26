"use client";

import { ShieldCheck, Undo2 } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { StateTile } from "@/components/states/state-tile";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { Notice } from "@/components/ui/notice";
import { unblockIp } from "@/lib/actions/ip-blocks";
import type { ShownBlock } from "@/lib/ip-blocks";

const heads = [
  { name: "IP address" },
  { name: "Reason" },
  { name: "Blocked by" },
  { name: "Ends" },
  { name: "Actions", isHidden: true },
];

export function BlockList({ blocks }: { blocks: ShownBlock[] }) {
  const { state, formAction } = useFormAction(unblockIp);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FormError error={state.error} />
      {state.saved && <Notice tone="success" title={state.saved} />}
      {blocks.length > 0 ? (
        <DataTable label="Blocked addresses" heads={heads}>
          {blocks.map(({ ip, reason, blockedBy, ends }) => (
            <DataRow key={ip}>
              <DataCell className="min-w-0 basis-full font-mono text-label font-semibold break-all @3xl:max-w-56 @3xl:min-w-42">
                {ip}
              </DataCell>
              <DataCell className="min-w-0 basis-full break-words @3xl:max-w-64">
                {reason}
              </DataCell>
              <DataCell label="Blocked by">{blockedBy}</DataCell>
              <DataCell label="Ends" className="@3xl:whitespace-nowrap">
                {ends}
              </DataCell>
              <DataCell className="basis-full">
                <form action={formAction} className="@3xl:text-right">
                  <input type="hidden" name="ip" value={ip} />
                  <SubmitButton variant="secondary" aria-label={`Unblock ${ip}`}>
                    <Undo2 size={20} aria-hidden />
                    Unblock
                  </SubmitButton>
                </form>
              </DataCell>
            </DataRow>
          ))}
        </DataTable>
      ) : (
        <StateTile
          tone="success"
          icon={ShieldCheck}
          title="No address is blocked"
          text="Addresses with too many tries show up here by themselves."
        />
      )}
    </div>
  );
}
