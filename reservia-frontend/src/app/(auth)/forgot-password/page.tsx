import type { Metadata } from "next";
import { AuthFrame } from "@/components/account/auth-frame";
import { ForgotForm } from "@/components/account/forgot-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description:
    "Forgot your Reservia password? Type your email and get a link to set a new one.",
  alternates: { canonical: "/forgot-password" },
};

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
