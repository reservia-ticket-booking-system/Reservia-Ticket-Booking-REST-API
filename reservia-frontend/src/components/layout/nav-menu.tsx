import { NavIcon } from "./nav-icon";
import type { NavItem } from "./nav-items";
import { NavLink } from "./nav-link";

type NavMenuProps = {
  items: NavItem[];
  onNavigate?: () => void;
};

export function NavMenu({ items, onNavigate }: NavMenuProps) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <li key={item.href}>
          <NavLink
            href={item.href}
            exact={item.exact}
            onClick={onNavigate}
            className="group flex h-12 items-center gap-3 rounded-control px-3 text-button font-medium text-ink-muted transition-colors duration-150 perspective-[240px] hover:bg-surface-raised aria-[current]:bg-brand-soft aria-[current]:font-semibold aria-[current]:text-brand-ink"
          >
            <NavIcon icon={item.icon} />
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
