"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { SelectField } from "@/components/ui/select-field";
import { linkWith } from "@/lib/own-event-views";

type EventSelectProps = {
  path: string;
  value: string;
  events: { id: number; name: string }[];
  keep?: Record<string, string | undefined>;
  children?: ReactNode;
};

export function EventSelect({
  path,
  value,
  events,
  keep = {},
  children,
}: EventSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <SelectField
      label="Event"
      value={value}
      aria-busy={isPending || undefined}
      onChange={(change) => {
        const link = linkWith(path, { ...keep, event: change.target.value });
        startTransition(() => router.replace(link, { scroll: false }));
      }}
    >
      {children}
      {events.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </SelectField>
  );
}
