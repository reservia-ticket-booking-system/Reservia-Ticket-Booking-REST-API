import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/session";

async function ShellOfUser({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?reason=ended");
  return <AppShell role={session.role}>{children}</AppShell>;
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <ShellOfUser>{children}</ShellOfUser>
    </Suspense>
  );
}
