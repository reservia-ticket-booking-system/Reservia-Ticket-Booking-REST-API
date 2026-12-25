import Link from "next/link";

type LogoProps = {
  onClick?: () => void;
  className?: string;
};

export function Logo({ onClick, className = "" }: LogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex h-12 items-center rounded-control font-display text-2xl font-bold ${className}`}
    >
      Reservia
    </Link>
  );
}
