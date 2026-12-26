"use client";

import { useRouter } from "next/navigation";
import { useTransition, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { kinds } from "@/lib/audit-names";
import { linkWith } from "@/lib/own-event-views";

type AuditFilterProps = {
  path: string;
  kind?: string;
  from: string;
  to: string;
  record?: string;
  keep: Record<string, string | undefined>;
};

export function AuditFilter({
  path,
  kind,
  from,
  to,
  record,
  keep,
}: AuditFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function show(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      new FormData(event.currentTarget),
    ) as Record<string, string>;
    const link = linkWith(path, {
      ...values,
      record: values.kind === kind ? record : undefined,
    });
    startTransition(() => router.push(link, { scroll: false }));
  }

  return (
    <form
      action={path}
      onSubmit={show}
      className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
    >
      {Object.entries(keep).map(
        ([name, value]) =>
          value && <input key={name} type="hidden" name={name} value={value} />,
      )}
      <SelectField
        label="Kind"
        name="kind"
        defaultValue={kind ?? ""}
        onChange={(change) => change.target.form?.requestSubmit()}
      >
        <option value="">Every kind</option>
        {Object.entries(kinds).map(([name, { many }]) => (
          <option key={name} value={name}>
            {many}
          </option>
        ))}
      </SelectField>
      <TextField label="From" name="from" type="date" defaultValue={from} />
      <TextField label="To" name="to" type="date" defaultValue={to} />
      <Button
        type="submit"
        variant="secondary"
        loading={isPending}
        className="h-13!"
      >
        Show
      </Button>
    </form>
  );
}
