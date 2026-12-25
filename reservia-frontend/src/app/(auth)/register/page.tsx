import type { Metadata } from "next";
import { AuthFrame } from "@/components/account/auth-frame";
import { RegisterForm } from "@/components/account/register-form";
import { nextPageIn } from "@/lib/access";

export const metadata: Metadata = { title: "Create account" };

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
      <RegisterForm next={nextPageIn(searchParams)} />
    </AuthFrame>
  );
}
