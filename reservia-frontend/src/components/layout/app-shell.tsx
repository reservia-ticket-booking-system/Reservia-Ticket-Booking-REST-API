import type { ReactNode } from "react";
import type { Role } from "@/lib/api/types";
import { Navbar } from "./navbar";
import { Sidebar } from "./sidebar";
import { SkipLink } from "./skip-link";
import { TabBar } from "./tab-bar";

type AppShellProps = {
  role: Role;
  children: ReactNode;
};

export function AppShell({ role, children }: AppShellProps) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <SkipLink />
      <Sidebar role={role} />
      <div className="lg:hidden">
        <Navbar />
      </div>
      <main
        id="content"
        tabIndex={-1}
        className="min-w-0 flex-1 overflow-x-clip px-4 pt-8 pb-28 outline-none md:px-16 lg:p-10"
      >
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </main>
      <TabBar role={role} />
    </div>
  );
}
