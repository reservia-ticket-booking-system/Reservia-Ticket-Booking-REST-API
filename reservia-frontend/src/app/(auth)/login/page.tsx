import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/account/auth-frame";
import { LoginForm } from "@/components/account/login-form";
import { Notice } from "@/components/ui/notice";
import { isInnerPath, pageAfterLogin } from "@/lib/access";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

const reasons = {
  ended: { tone: "warning", title: "Your login ended", text: "Log in again to go on." },
  password: { tone: "success", title: "Password saved", text: "Log in with the new one." },
  everywhere: { tone: "success", title: "Logged out on every device", text: "" },
} as const;

async function LoginArea({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next, reason } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(pageAfterLogin(user.role, next));

  const message = reasons[reason as keyof typeof reasons];

  return (
    <>
      {message && (
        <Notice tone={message.tone} title={message.title}>
          {message.text}
        </Notice>
      )}
      <LoginForm next={isInnerPath(next) ? next : undefined} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthFrame
      headline={
        <>
          Your seat <br />
          is waiting.
        </>
      }
      title="Log in"
      text="Welcome back."
    >
      <Suspense fallback={<LoginForm />}>
        <LoginArea searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}
