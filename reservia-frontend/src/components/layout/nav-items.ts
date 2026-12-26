import {
  Banknote,
  ChartNoAxesColumn,
  ClipboardList,
  FileText,
  House,
  LayoutGrid,
  Map,
  MessageSquare,
  QrCode,
  Search,
  ShieldX,
  Ticket,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/api/types";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

export const navbarItems: NavItem[] = [
  { href: "/events", label: "Explore", icon: Search },
  { href: "/tickets", label: "My tickets", icon: Ticket },
  { href: "/sell", label: "For organizers", icon: LayoutGrid },
];

export const menuItems: Record<Role | "visitor", NavItem[]> = {
  visitor: [
    { href: "/", label: "Home", icon: House, exact: true },
    { href: "/events", label: "Explore", icon: Search },
    { href: "/tickets", label: "My tickets", icon: Ticket },
    { href: "/sell", label: "For organizers", icon: LayoutGrid },
    { href: "/faq", label: "Questions", icon: MessageSquare },
  ],
  customer: [
    { href: "/home", label: "Home", icon: House },
    { href: "/events", label: "Explore", icon: Search },
    { href: "/bookings", label: "My bookings", icon: Ticket },
    { href: "/tickets", label: "My tickets", icon: QrCode },
    { href: "/profile", label: "Profile", icon: User },
    { href: "/sell", label: "For organizers", icon: LayoutGrid },
  ],
  organizer: [
    {
      href: "/organizer",
      label: "Dashboard",
      icon: ChartNoAxesColumn,
      exact: true,
    },
    { href: "/organizer/events", label: "My events", icon: LayoutGrid },
    { href: "/organizer/locations", label: "Locations", icon: Map },
    { href: "/organizer/bookings", label: "Bookings", icon: Ticket },
    { href: "/organizer/scan", label: "Scan tickets", icon: QrCode },
    { href: "/profile", label: "Profile", icon: User },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: ChartNoAxesColumn, exact: true },
    { href: "/admin/users", label: "Users", icon: Users },
    {
      href: "/admin/organizer-requests",
      label: "Organizer requests",
      icon: ClipboardList,
    },
    { href: "/admin/events", label: "Events", icon: LayoutGrid },
    { href: "/admin/locations", label: "Locations", icon: Map },
    { href: "/admin/bookings", label: "Bookings", icon: Ticket },
    { href: "/admin/payments", label: "Payments", icon: Banknote },
    { href: "/admin/audit", label: "Audit logs", icon: FileText },
    { href: "/admin/ip-blocks", label: "IP blocks", icon: ShieldX },
  ],
};

export const tabItems: Record<Role, NavItem[]> = {
  customer: [
    { href: "/home", label: "Home", icon: House },
    { href: "/events", label: "Explore", icon: Search },
    { href: "/bookings", label: "Bookings", icon: Ticket },
    { href: "/tickets", label: "Tickets", icon: QrCode },
    { href: "/profile", label: "Profile", icon: User },
  ],
  organizer: [
    { href: "/organizer", label: "Home", icon: ChartNoAxesColumn, exact: true },
    { href: "/organizer/events", label: "Events", icon: LayoutGrid },
    { href: "/organizer/scan", label: "Scan", icon: QrCode },
    { href: "/organizer/bookings", label: "Bookings", icon: Ticket },
    { href: "/organizer/locations", label: "Places", icon: Map },
  ],
  admin: [
    { href: "/admin", label: "Home", icon: ChartNoAxesColumn, exact: true },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/bookings", label: "Bookings", icon: Ticket },
    { href: "/admin/payments", label: "Payments", icon: Banknote },
  ],
};

export const footerItems = [
  { href: "/events", label: "Explore" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "Questions" },
  { href: "/contact", label: "Contact" },
  { href: "/terms", label: "Terms" },
  { href: "/refund", label: "Refunds" },
  { href: "/privacy", label: "Privacy" },
];

export function isCurrent(pathname: string, href: string, exact = false) {
  return pathname === href || (!exact && pathname.startsWith(`${href}/`));
}
