import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFrame } from "@/components/account/auth-frame";
import { ResetForm } from "@/components/account/reset-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "New password",
  referrer: "no-referrer",
};

async function ResetArea({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  return <ResetForm token={typeof token === "string" ? token : ""} />;
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <AuthFrame
      headline="Fresh start."
      title="New password"
      text="You are logged out on every other device after this."
    >
      <Suspense fallback={<Skeleton className="h-64" />}>
        <ResetArea searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}
