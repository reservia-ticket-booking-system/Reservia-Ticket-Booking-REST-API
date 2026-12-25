import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFrame } from "@/components/account/auth-frame";
import { RegisterForm } from "@/components/account/register-form";
import { isInnerPath } from "@/lib/access";

export const metadata: Metadata = { title: "Create account" };

async function RegisterArea({
  searchParams,
}: Pick<PageProps<"/register">, "searchParams">) {
  const { next } = await searchParams;
  return <RegisterForm next={isInnerPath(next) ? next : undefined} />;
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthFrame
      headline={
        <>
          Pick it. <br />
          Keep it.
        </>
      }
      title="Create account"
      text="We send a 6-digit code to your email."
    >
      <Suspense fallback={<RegisterForm />}>
        <RegisterArea searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}
