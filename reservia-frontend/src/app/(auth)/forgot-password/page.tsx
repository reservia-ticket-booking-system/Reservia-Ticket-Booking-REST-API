import type { Metadata } from "next";
import { AuthFrame } from "@/components/account/auth-frame";
import { ForgotForm } from "@/components/account/forgot-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthFrame
      headline="It happens."
      title="Forgot password"
      text="Type your email. We send you a link."
    >
      <ForgotForm />
    </AuthFrame>
  );
}
