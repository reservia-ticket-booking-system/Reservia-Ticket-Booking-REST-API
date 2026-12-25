import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <AppShell role="customer">{children}</AppShell>;
}
