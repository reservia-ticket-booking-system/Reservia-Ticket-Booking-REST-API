import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { PageMeta } from "@/lib/api/types";
import { buttonStyles } from "./button-styles";

type PagesProps = {
  meta: PageMeta;
  linkTo: (page: number) => string;
};

export function Pages({ meta, linkTo }: PagesProps) {
  const { page, limit, total, totalPages } = meta;
  const first = (page - 1) * limit + 1;
  const near = [page - 1, page, page + 1].filter(
    (number) => number >= 1 && number <= totalPages,
  );

  return (
    <nav aria-label="Pages" className="flex flex-col gap-3">
      <p className="text-label text-ink-muted">
        {first} to {Math.min(page * limit, total)} of {total}
      </p>
      {totalPages > 1 && (
        <div className="flex flex-wrap gap-2">
          {page > 1 && (
            <Link href={linkTo(page - 1)} className={buttonStyles("secondary")}>
              <ArrowLeft size={20} aria-hidden />
              Back
            </Link>
          )}
          {near.map((number) => (
            <Link
              key={number}
              href={linkTo(number)}
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
              className={`${buttonStyles("secondary", "icon")} aria-[current]:border-ink aria-[current]:ring-1 aria-[current]:ring-ink`}
            >
              {number}
            </Link>
          ))}
          {page < totalPages && (
            <Link href={linkTo(page + 1)} className={buttonStyles("secondary")}>
              Next
              <ArrowRight size={20} aria-hidden />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
