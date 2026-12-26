import { Suspense, type ReactNode } from "react";
import { getSession } from "@/lib/session";

type VisitorsOnlyProps = { children: ReactNode; fallback?: ReactNode };

async function Visitors({ children }: { children: ReactNode }) {
  return (await getSession()) ? null : children;
}

export function VisitorsOnly({ children, fallback }: VisitorsOnlyProps) {
  return (
    <Suspense fallback={fallback}>
      <Visitors>{children}</Visitors>
    </Suspense>
  );
}
