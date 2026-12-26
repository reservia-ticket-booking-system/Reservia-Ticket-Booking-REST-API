import Link from "next/link";
import { footerItems } from "./nav-items";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="page-width mt-16 pb-8 md:mt-24">
      <div className="flex flex-col gap-2 border-t border-line pt-6 text-label text-ink-muted lg:flex-row lg:items-center lg:justify-between lg:pr-8">
        <Logo className="self-start text-ink" />
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5">
            {footerItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex h-12 items-center hover:text-brand-ink hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>© 2027 Reservia</p>
      </div>
    </footer>
  );
}
