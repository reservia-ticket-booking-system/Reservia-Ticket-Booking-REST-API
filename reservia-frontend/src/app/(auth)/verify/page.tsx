import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/account/auth-frame";
import { VerifyForm } from "@/components/account/verify-form";
import { Skeleton } from "@/components/ui/skeleton";
import { isInnerPath } from "@/lib/access";
import { waitingEmail } from "@/lib/waiting-email";

export const metadata: Metadata = { title: "Type the code" };

async function VerifyArea({
  searchParams,
}: Pick<PageProps<"/verify">, "searchParams">) {
  const { next } = await searchParams;
  const email = await waitingEmail();
  if (!email) redirect("/login");

  return (
    <>
      <p className="-mt-4 text-ink-muted">
        We sent 6 digits to <span className="break-all text-ink">{email}</span>.
      </p>
      <VerifyForm next={isInnerPath(next) ? next : undefined} />
    </>
  );
}

export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <AuthFrame
      headline={
        <>
          One small <br />
          step.
        </>
      }
      title="Type the code"
    >
      <Suspense fallback={<Skeleton className="h-56" />}>
        <VerifyArea searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}
