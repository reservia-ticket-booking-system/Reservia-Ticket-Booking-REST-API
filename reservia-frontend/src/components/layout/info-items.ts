import {
  FileText,
  Mail,
  MessageSquare,
  RotateCcw,
  Star,
} from "lucide-react";
import type { NavItem } from "./nav-items";

export const infoItems: NavItem[] = [
  { href: "/about", label: "About", icon: Star },
  { href: "/faq", label: "Questions", icon: MessageSquare },
  { href: "/contact", label: "Contact", icon: Mail },
  { href: "/terms", label: "Terms", icon: FileText },
  { href: "/refund", label: "Refunds", icon: RotateCcw },
];
