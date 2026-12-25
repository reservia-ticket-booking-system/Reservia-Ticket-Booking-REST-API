import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-12 items-center gap-2 self-start text-label text-ink-muted hover:text-brand-ink"
    >
      <ArrowLeft size={16} aria-hidden />
      {children}
    </Link>
  );
}
