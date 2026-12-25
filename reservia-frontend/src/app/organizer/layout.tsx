import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function OrganizerLayout({ children }: { children: ReactNode }) {
  return <AppShell role="organizer">{children}</AppShell>;
}
