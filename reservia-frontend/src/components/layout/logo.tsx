import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex h-12 items-center rounded-control font-display text-2xl font-bold ${className}`}
    >
      Reservia
    </Link>
  );
}
