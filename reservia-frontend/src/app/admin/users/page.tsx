import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddOrganizer } from "@/components/admin/add-organizer";
import { UserList } from "@/components/admin/user-list";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { Button } from "@/components/ui/button";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { TextField } from "@/components/ui/text-field";
import type { Role } from "@/lib/api/types";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { requireRole } from "@/lib/session";
import { roleNames } from "@/lib/user";
import { countUsers, getUsers } from "@/lib/users";

type UsersPageProps = PageProps<"/admin/users">;

export const metadata: Metadata = { title: "Users" };

const path = "/admin/users";
const roles = Object.keys(roleNames) as Role[];

async function Counts() {
  await requireRole("admin");
  const counts = await Promise.all(roles.map(countUsers));
  return roles
    .map((role, index) => {
      const name = roleNames[role].toLowerCase();
      const count = counts[index];
      return `${count.toLocaleString("en-IN")} ${count === 1 ? name : `${name}s`}`;
    })
    .join(", ");
}

async function UserArea({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const role = roles.find((name) => name === firstOf(params.role));
  const search = firstOf(params.search).slice(0, 100);
  const page = readPage(params.page);

  await requireRole("admin");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (role) query.set("role", role);
  if (search) query.set("search", search);
  const { users, meta } = await getUsers(query.toString());
  if (page > 1 && users.length === 0) {
    redirect(linkWith(path, { role, search, page: meta.totalPages }));
  }

  return (
    <>
      <Form action={path} className="flex flex-wrap items-end gap-3">
        {role && <input type="hidden" name="role" value={role} />}
        <TextField
          key={search}
          label="Name or email"
          name="search"
          type="search"
          icon={Search}
          maxLength={100}
          autoComplete="off"
          defaultValue={search}
          className="flex-1 basis-56"
        />
        <Button type="submit" variant="secondary" className="h-13!">
          Search
        </Button>
      </Form>
      <nav aria-label="Roles" className="flex flex-wrap gap-2">
        <ChipLink active={!role} href={linkWith(path, { search })}>
          All
        </ChipLink>
        {roles.map((name) => (
          <ChipLink
            key={name}
            active={name === role}
            href={linkWith(path, { role: name, search })}
          >
            {roleNames[name]}s
          </ChipLink>
        ))}
      </nav>
      <UserList users={users} />
      {users.length > 0 && (
        <Pages
          meta={meta}
          linkTo={(number) => linkWith(path, { role, search, page: number })}
        />
      )}
    </>
  );
}

export default function UsersPage(props: UsersPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        text={
          <Suspense fallback="Everybody with an account.">
            <Counts />
          </Suspense>
        }
      >
        Users
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <SafeArea title="We could not load the users">
            <Suspense fallback={<ListSkeleton />}>
              <UserArea {...props} />
            </Suspense>
          </SafeArea>
        </div>
        <AddOrganizer />
      </div>
    </div>
  );
}
