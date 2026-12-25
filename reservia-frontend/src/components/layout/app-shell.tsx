import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/user";
import { Navbar } from "./navbar";
import { Sidebar } from "./sidebar";
import { SkipLink } from "./skip-link";
import { TabBar } from "./tab-bar";

type AppShellProps = {
  user: CurrentUser;
  children: ReactNode;
};

export function AppShell({ user, children }: AppShellProps) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <SkipLink />
      <Sidebar user={user} />
      <div className="lg:hidden">
        <Navbar user={user} />
      </div>
      <main
        id="content"
        tabIndex={-1}
        className="min-w-0 flex-1 px-4 pt-8 pb-28 outline-none md:px-16 lg:p-10"
      >
        {children}
      </main>
      <TabBar user={user} />
    </div>
  );
}
