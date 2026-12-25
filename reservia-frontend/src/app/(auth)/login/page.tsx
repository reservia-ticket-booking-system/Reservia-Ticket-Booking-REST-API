import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/account/auth-frame";
import { LoginForm } from "@/components/account/login-form";
import { Notice } from "@/components/ui/notice";
import { nextPageIn, pageAfterLogin } from "@/lib/access";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

const reasons = {
  ended: { tone: "warning", title: "Your login ended", text: "Log in again to go on." },
  password: { tone: "success", title: "Password saved", text: "Log in with the new one." },
  everywhere: { tone: "success", title: "Logged out on every device", text: "" },
} as const;

async function LoginNotice({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next, reason } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(pageAfterLogin(user.role, next));

  const message = reasons[reason as keyof typeof reasons];
  if (!message) return null;

  return (
    <Notice tone={message.tone} title={message.title}>
      {message.text}
    </Notice>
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
      <Suspense>
        <LoginNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm next={nextPageIn(searchParams)} />
    </AuthFrame>
  );
}
