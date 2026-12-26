"use client";

import { LayoutGrid, Shield, ShieldX, Undo2, User, Users } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { StateTile } from "@/components/states/state-tile";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataCell, DataRow, DataTable } from "@/components/ui/data-table";
import { Notice } from "@/components/ui/notice";
import { switchUser } from "@/lib/actions/users";
import { roleNames } from "@/lib/user";
import type { ShownUser } from "@/lib/users";
import { EditUser } from "./edit-user";

const heads = [
  { name: "User" },
  { name: "Role" },
  { name: "State" },
  { name: "Since" },
  { name: "Change", isHidden: true },
];

const roleLooks = {
  customer: { tone: "brand", icon: User },
  organizer: { tone: "success", icon: LayoutGrid },
  admin: { tone: "danger", icon: Shield },
} as const;

type UserActionProps = { user: ShownUser; onDone: (text: string) => void };

function SwitchUser({ user, onDone }: UserActionProps) {
  const { id, name, isActive } = user;
  const Icon = isActive ? ShieldX : Undo2;
  const label = `Switch ${name} ${isActive ? "off" : "on"}`;

  return (
    <ConfirmDialog
      tone={isActive ? "danger" : "success"}
      title={`Switch ${name} ${isActive ? "off" : "on"}?`}
      text={
        isActive
          ? "They cannot use Reservia until you switch the account on again. Bookings and events stay."
          : "They can log in again with the same password."
      }
      yes={isActive ? "Yes, switch off" : "Yes, switch on"}
      no="Not now"
      icon={Icon}
      action={async () => {
        const answer = await switchUser(id, !isActive);
        if (answer.saved) onDone(`${name}: ${answer.saved}`);
        return answer;
      }}
      trigger={
        <Button variant="plain" size="icon" aria-label={label}>
          <Icon
            size={20}
            aria-hidden
            className={isActive ? "text-danger" : "text-success"}
          />
        </Button>
      }
    />
  );
}

function UserLine({ user, onDone }: UserActionProps) {
  const { tone, icon } = roleLooks[user.role];

  return (
    <DataRow>
      <DataCell className="min-w-0 basis-full @2xl:flex-1 @2xl:basis-0 @3xl:max-w-72">
        <span className="flex items-center gap-3">
          <Avatar name={user.name} />
          <span className="min-w-0 text-label">
            <span className="block text-base font-semibold break-words">
              {user.name}
              {user.isYou && (
                <span className="font-normal text-ink-muted"> (you)</span>
              )}
            </span>
            <span className="block break-all text-ink-muted">{user.email}</span>
          </span>
        </span>
      </DataCell>
      <DataCell className="@2xl:w-28 @3xl:w-auto">
        <Badge tone={tone} icon={icon}>
          {roleNames[user.role]}
        </Badge>
      </DataCell>
      <DataCell className="@2xl:w-29 @3xl:w-auto">
        {!user.isActive ? (
          <Badge tone="neutral">Off</Badge>
        ) : user.isVerified ? (
          <Badge tone="success">Active</Badge>
        ) : (
          <Badge tone="warning">Not verified</Badge>
        )}
      </DataCell>
      <DataCell className="text-label whitespace-nowrap @2xl:w-22 @3xl:w-auto">{user.since}</DataCell>
      <DataCell className="basis-full @2xl:w-24 @2xl:basis-auto @3xl:w-auto">
        <span className="flex @3xl:justify-end">
          <EditUser user={user} onDone={onDone} />
          {!user.isYou && <SwitchUser user={user} onDone={onDone} />}
        </span>
      </DataCell>
    </DataRow>
  );
}

export function UserList({ users }: { users: ShownUser[] }) {
  const [done, setDone] = useState<string>();

  return (
    <>
      {done && <Notice tone="success" title={done} />}
      {users.length > 0 ? (
        <DataTable label="Users" heads={heads}>
          {users.map((user) => (
            <UserLine key={user.id} user={user} onDone={setDone} />
          ))}
        </DataTable>
      ) : (
        <StateTile
          tone="neutral"
          icon={Users}
          title="Nobody found"
          text="Try another name or another role."
        />
      )}
    </>
  );
}
