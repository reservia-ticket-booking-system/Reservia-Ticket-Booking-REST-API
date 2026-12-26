import { LogOut } from "lucide-react";
import Link from "next/link";
import { SubmitButton } from "@/components/forms/submit-button";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { logout } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/session";
import { roleNames } from "@/lib/user";

export async function UserBox() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <div className="flex items-center gap-1 rounded-control bg-surface-raised p-2">
      <Link
        href="/profile"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-control p-1"
      >
        <Avatar name={user.name} />
        <span className="flex min-w-0 flex-col">
          <span className="line-clamp-2 text-label font-semibold break-words">
            {user.name}
          </span>
          <span className="text-label text-ink-muted">
            {roleNames[user.role]}
          </span>
        </span>
      </Link>
      <form action={logout}>
        <SubmitButton
          variant="plain"
          size="icon"
          aria-label="Log out"
          title="Log out"
          className="text-ink-muted"
        >
          <LogOut size={20} aria-hidden />
        </SubmitButton>
      </form>
    </div>
  );
}

export function UserBoxSkeleton() {
  return <Skeleton className="h-17" />;
}
