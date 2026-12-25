import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { roleNames, type CurrentUser } from "@/lib/user";

type UserBoxProps = {
  user: CurrentUser;
  onNavigate?: () => void;
};

export function UserBox({ user, onNavigate }: UserBoxProps) {
  return (
    <Link
      href="/profile"
      onClick={onNavigate}
      className="flex items-center gap-3 rounded-control bg-surface-raised p-3"
    >
      <Avatar name={user.name} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-label font-semibold">{user.name}</span>
        <span className="text-label text-ink-muted">
          {roleNames[user.role]}
        </span>
      </span>
    </Link>
  );
}
