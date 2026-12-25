"use client";

import { FileText, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { StateTile } from "@/components/states/state-tile";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import type { ShownLog } from "@/lib/audit";
import { actionNames } from "@/lib/audit-names";
import { linkWith } from "@/lib/own-event-views";
import { ActionMark } from "./action-mark";

const columns =
  "@2xl:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.2fr)_8.25rem_8.25rem]";

const titleOf = ({ record, action }: ShownLog) =>
  `${record}, ${actionNames[action].done}`;

const whoAndWhen = ({ person, when }: ShownLog) =>
  `${person?.name ?? "Deleted account"} · ${when}`;

function missingDetails({ kind, action }: ShownLog) {
  if (kind === "resources" && action === "UPDATE") {
    return "No details were kept. This is how a new poster shows up.";
  }
  if (kind === "resources" && action === "DELETE") {
    return "The event was deleted, or only its poster. The log does not say which.";
  }
  return "No other details were kept for this one.";
}

function Changes({ log }: { log: ShownLog }) {
  const hasOld = log.changes.some(({ before }) => before !== null);

  if (log.changes.length === 0) {
    return (
      <p className="text-label text-ink-muted">{missingDetails(log)}</p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        aria-hidden
        className={`grid gap-3 text-label font-semibold ${hasOld ? "grid-cols-2" : ""}`}
      >
        {hasOld && (
          <span className="flex items-center gap-1.5 text-danger">
            <Minus size={16} />
            Old
          </span>
        )}
        <span className="flex items-center gap-1.5 text-success">
          <Plus size={16} />
          New
        </span>
      </div>
      <dl className="flex flex-col gap-3">
        {log.changes.map(({ field, name, before, after }) => (
          <div
            key={field}
            className={`grid items-start gap-x-3 gap-y-1.5 border-t border-line pt-3 ${hasOld ? "grid-cols-2" : ""}`}
          >
            <dt className="col-span-full text-label text-ink-muted">{name}</dt>
            {hasOld && (
              <dd
                className={`rounded-control px-2.5 py-1.5 font-mono text-label wrap-anywhere whitespace-pre-line ${before === null ? "text-ink-muted" : "bg-danger-soft"}`}
              >
                <span className="sr-only">Old: </span>
                {before ?? "–"}
              </dd>
            )}
            <dd
              className={`rounded-control px-2.5 py-1.5 font-mono text-label wrap-anywhere whitespace-pre-line ${after === null ? "text-ink-muted" : "bg-success-soft"}`}
            >
              <span className="sr-only">New: </span>
              {after ?? "–"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type MoreAboutProps = { log: ShownLog; path: string; onGo?: () => void };

function MoreAbout({ log, path, onGo }: MoreAboutProps) {
  const { kind, recordId, record, person } = log;
  const links = [
    kind === "resources" &&
      recordId && {
        text: "Open this event",
        href: `/admin/events/${recordId}`,
      },
    recordId && {
      text: `Everything about ${record}`,
      href: linkWith(path, { kind, record: recordId }),
    },
    person && {
      text: `Everything by ${person.name}`,
      href: linkWith(path, { person: person.id }),
    },
  ].filter((link) => typeof link === "object" && link !== null);

  return links.map(({ text, href }) => (
    <Link
      key={href}
      href={href}
      onClick={onGo}
      className={`${buttonStyles("secondary")} h-auto! min-h-12 w-full py-2 text-center whitespace-normal! wrap-anywhere`}
    >
      {text}
    </Link>
  ));
}

type AuditListProps = { logs: ShownLog[]; path: string; children: ReactNode };

export function AuditList({ logs, path, children }: AuditListProps) {
  const [pickedId, setPickedId] = useState<number>();
  const [isOpen, setIsOpen] = useState(false);
  const row = useRef<HTMLButtonElement>(null);
  const picked = logs.find(({ id }) => id === pickedId) ?? logs[0];

  if (!picked) {
    return (
      <StateTile
        tone="neutral"
        icon={FileText}
        title="Nothing written here"
        text="Try another kind, action or date."
      />
    );
  }

  function pick(id: number, button: HTMLButtonElement) {
    setPickedId(id);
    row.current = button;
    if (!window.matchMedia("(min-width: 80rem)").matches) setIsOpen(true);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="@container overflow-hidden rounded-card bg-surface shadow-card">
          <div
            aria-hidden
            className={`hidden gap-3 bg-surface-raised px-5 py-3 text-label font-semibold text-ink-muted @2xl:grid ${columns}`}
          >
            <span>Action</span>
            <span>Record</span>
            <span>Who</span>
            <span>IP</span>
            <span>When</span>
          </div>
          <ul aria-label="Audit log">
            {logs.map((log) => (
              <li key={log.id} className="border-t border-line first:border-t-0">
                <button
                  type="button"
                  onClick={(event) => pick(log.id, event.currentTarget)}
                  aria-current={log === picked ? "true" : undefined}
                  className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 p-4 text-left text-label -outline-offset-3 transition-colors duration-150 hover:bg-surface-raised @2xl:gap-3 @2xl:px-5 xl:aria-[current]:bg-brand-soft ${columns}`}
                >
                  <ActionMark action={log.action} />
                  <span className="text-right wrap-anywhere @2xl:text-left">
                    {log.record}
                  </span>
                  <span className="wrap-anywhere">
                    {log.person?.name ?? "Deleted account"}
                  </span>
                  <span className="max-w-40 text-right font-mono wrap-anywhere @2xl:text-left">
                    {log.ip}
                  </span>
                  <span className="text-ink-muted @2xl:whitespace-nowrap">
                    {log.when}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {children}
      </div>
      <Card
        role="region"
        aria-label="Details"
        aria-live="polite"
        className="hidden flex-col gap-4 xl:sticky xl:top-6 xl:flex xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-card font-semibold wrap-anywhere">
            {titleOf(picked)}
          </h2>
          <p className="text-label text-ink-muted wrap-anywhere">
            {whoAndWhen(picked)}
          </p>
        </div>
        <Changes log={picked} />
        <MoreAbout log={picked} path={path} />
      </Card>
      <Dialog
        title={titleOf(picked)}
        description={whoAndWhen(picked)}
        open={isOpen}
        onOpenChange={setIsOpen}
        returnTo={row}
      >
        <div className="flex w-full flex-col gap-4">
          <Changes log={picked} />
          <MoreAbout
            log={picked}
            path={path}
            onGo={() => setIsOpen(false)}
          />
          <DialogClose>
            <Button variant="plain">Close</Button>
          </DialogClose>
        </div>
      </Dialog>
    </div>
  );
}
