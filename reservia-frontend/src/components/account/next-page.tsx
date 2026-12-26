"use client";

import { Suspense, use, type ReactNode } from "react";
import { TextLink } from "./text-link";

export type NextPage = Promise<string | undefined>;

type NextPageLinkProps = { href: string; next: NextPage; children: ReactNode };

function Field({ next }: { next: NextPage }) {
  return <input type="hidden" name="next" value={use(next) ?? ""} />;
}

function LinkWithPage({ href, next, children }: NextPageLinkProps) {
  const page = use(next);
  const query = page ? `?next=${encodeURIComponent(page)}` : "";
  return <TextLink href={`${href}${query}`}>{children}</TextLink>;
}

export function NextPageField({ next }: { next: NextPage }) {
  return (
    <Suspense>
      <Field next={next} />
    </Suspense>
  );
}

export function NextPageLink(props: NextPageLinkProps) {
  const { href, children } = props;

  return (
    <Suspense fallback={<TextLink href={href}>{children}</TextLink>}>
      <LinkWithPage {...props} />
    </Suspense>
  );
}
