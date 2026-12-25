import { Menu, User } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/session";
import { MobileMenu } from "./mobile-menu";
import { UserBox } from "./user-box";

function LoginLink() {
  return (
    <Link href="/login" className={buttonStyles()}>
      <User size={20} aria-hidden />
      Log in
    </Link>
  );
}

export async function NavbarAccount() {
  const user = await getCurrentUser();

  return (
    <>
      {user ? (
        <Link
          href="/profile"
          className="grid size-12 place-items-center rounded-full"
        >
          <Avatar name={user.name} />
          <span className="sr-only">Profile of {user.name}</span>
        </Link>
      ) : (
        <LoginLink />
      )}
      <div className="lg:hidden">
        <MobileMenu
          menu={user?.role ?? "visitor"}
          account={user ? <UserBox /> : <LoginLink />}
          trigger={
            <Button
              variant="secondary"
              size="icon"
              aria-label="Open menu"
              className="rounded-r-3xl"
            >
              <Menu size={20} aria-hidden />
            </Button>
          }
        />
      </div>
    </>
  );
}

export function NavbarAccountSkeleton() {
  return (
    <>
      <Skeleton className="h-12 w-28" />
      <Skeleton className="size-12 rounded-r-3xl lg:hidden" />
    </>
  );
}
