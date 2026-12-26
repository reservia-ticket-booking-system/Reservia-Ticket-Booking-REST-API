import { Suspense } from "react";
import { Logo } from "./logo";
import { NavIcon } from "./nav-icon";
import { navbarItems, sellItem, type NavItem } from "./nav-items";
import { NavLink } from "./nav-link";
import { NavbarAccount, NavbarAccountSkeleton } from "./navbar-account";
import { ThemeToggle } from "./theme-toggle";
import { VisitorsOnly } from "./visitors-only";

function BarLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      href={item.href}
      className="group flex h-12 items-center gap-2 rounded-control px-3 text-button font-medium transition-colors duration-150 perspective-[240px] hover:text-brand-ink aria-[current]:font-semibold aria-[current]:text-brand-ink"
    >
      <NavIcon icon={item.icon} />
      {item.label}
    </NavLink>
  );
}

export function Navbar() {
  return (
    <header className="page-width sticky top-3 z-40 mt-3 lg:top-5 lg:mt-5">
      <div className="flex h-15 items-center justify-between gap-3 rounded-full bg-surface/90 pr-1.5 pl-5 shadow-card backdrop-blur-md lg:h-17 lg:pr-3 lg:pl-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-2">
            {navbarItems.map((item) => (
              <li key={item.href}>
                <BarLink item={item} />
              </li>
            ))}
            <VisitorsOnly
              fallback={
                <li className="invisible">
                  <BarLink item={sellItem} />
                </li>
              }
            >
              <li>
                <BarLink item={sellItem} />
              </li>
            </VisitorsOnly>
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>
          <Suspense fallback={<NavbarAccountSkeleton />}>
            <NavbarAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
