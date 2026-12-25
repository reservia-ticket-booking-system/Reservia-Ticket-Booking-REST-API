import { X } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionIcon } from "@/components/admin/action-mark";
import { AuditFilter } from "@/components/admin/audit-filter";
import { AuditList } from "@/components/admin/audit-list";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { ChipLink } from "@/components/ui/chip-link";
import { Notice } from "@/components/ui/notice";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import type { AuditAction } from "@/lib/api/types";
import { getAuditLogs } from "@/lib/audit";
import { actionNames, kinds, recordName } from "@/lib/audit-names";
import { readDay } from "@/lib/event-filters";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { requireRole } from "@/lib/session";

type AuditPageProps = PageProps<"/admin/audit">;

export const metadata: Metadata = { title: "Audit log" };

const path = "/admin/audit";
const actions = Object.keys(actionNames) as AuditAction[];

function readNumber(value: string) {
  return /^[1-9]\d{0,8}$/.test(value) ? value : undefined;
}

async function AuditArea({ searchParams }: AuditPageProps) {
  const params = await searchParams;
  const kind = Object.keys(kinds).find((name) => name === firstOf(params.kind));
  const action = actions.find((name) => name === firstOf(params.action));
  const from = readDay(firstOf(params.from));
  const to = readDay(firstOf(params.to));
  const person = readNumber(firstOf(params.person));
  const record = kind && readNumber(firstOf(params.record));
  const page = readPage(params.page);
  const filters = { kind, action, from, to, person, record };
  const isBackwards = Boolean(from && to && from > to);

  await requireRole("admin");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (kind) query.set("entityName", kind);
  if (record) query.set("entityId", record);
  if (action) query.set("action", action);
  if (person) query.set("userId", person);
  if (from) query.set("from", `${from}T00:00:00+06:00`);
  if (to) query.set("to", `${to}T23:59:59.999+06:00`);
  const found = isBackwards ? null : await getAuditLogs(query.toString());
  if (found && page > 1 && found.logs.length === 0) {
    redirect(linkWith(path, { ...filters, page: found.meta.totalPages }));
  }

  const name = found?.logs.find(({ person }) => person)?.person?.name;
  const limits = [
    kind &&
      record && {
        text: `Only ${recordName(kind, record)}`,
        href: linkWith(path, { ...filters, record: undefined }),
      },
    person && {
      text: `Only by ${name ?? `user ${person}`}`,
      href: linkWith(path, { ...filters, person: undefined }),
    },
  ].filter((limit) => typeof limit === "object");

  return (
    <>
      <AuditFilter
        key={linkWith(path, { kind, from, to })}
        path={path}
        kind={kind}
        from={from}
        to={to}
        record={record}
        keep={{ action, person }}
      />
      <nav aria-label="Actions" className="flex flex-wrap gap-2">
        {actions.map((name) => (
          <ChipLink
            key={name}
            active={name === action}
            href={linkWith(path, {
              ...filters,
              action: name === action ? undefined : name,
            })}
          >
            <ActionIcon action={name} />
            {actionNames[name].name}
          </ChipLink>
        ))}
      </nav>
      {limits.length > 0 && (
        <nav aria-label="Remove a limit" className="flex flex-wrap gap-2">
          {limits.map(({ text, href }) => (
            <ChipLink key={text} active href={href}>
              {text}
              <X size={16} aria-label="Remove" />
            </ChipLink>
          ))}
        </nav>
      )}
      {found ? (
        <AuditList logs={found.logs} path={path}>
          <Pages
            meta={found.meta}
            linkTo={(number) => linkWith(path, { ...filters, page: number })}
          />
        </AuditList>
      ) : (
        <Notice
          tone="warning"
          title="The first date is after the last date."
          urgent
        />
      )}
    </>
  );
}

export default function AuditPage(props: AuditPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Who changed what, and from where.">Audit log</PageTitle>
      <SafeArea title="We could not load the audit log">
        <Suspense fallback={<ListSkeleton />}>
          <AuditArea {...props} />
        </Suspense>
      </SafeArea>
    </div>
  );
}
