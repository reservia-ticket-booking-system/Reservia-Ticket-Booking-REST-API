import { Menu, User } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import type { CurrentUser } from "@/lib/user";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavIcon } from "./nav-icon";
import { navbarItems } from "./nav-items";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";

export function Navbar({ user }: { user?: CurrentUser }) {
  return (
    <header className="page-width sticky top-3 z-40 mt-3 lg:top-5 lg:mt-5">
      <div className="flex h-15 items-center justify-between gap-3 rounded-full bg-surface/90 pr-1.5 pl-5 shadow-card backdrop-blur-md lg:h-17 lg:pr-3 lg:pl-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-2">
            {navbarItems.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={item.href}
                  className="group flex h-12 items-center gap-2 rounded-control px-3 text-button font-medium transition-colors duration-150 perspective-[240px] hover:text-brand-ink aria-[current]:font-semibold aria-[current]:text-brand-ink"
                >
                  <NavIcon icon={item.icon} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>
          {user ? (
            <Link
              href="/profile"
              aria-label={`Profile of ${user.name}`}
              className="grid size-12 place-items-center rounded-full"
            >
              <Avatar name={user.name} />
            </Link>
          ) : (
            <Link href="/login" className={buttonStyles()}>
              <User size={20} aria-hidden />
              Log in
            </Link>
          )}
          <div className="lg:hidden">
            <MobileMenu
              user={user}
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
        </div>
      </div>
    </header>
  );
}
