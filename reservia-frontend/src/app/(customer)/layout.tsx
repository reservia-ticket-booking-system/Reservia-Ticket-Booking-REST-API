import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { sampleUsers } from "@/lib/sample-users";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <AppShell user={sampleUsers.customer}>{children}</AppShell>;
}
