import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordForm } from "@/components/account/password-form";
import { ProfileForm } from "@/components/account/profile-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { SafeArea } from "@/components/states/safe-area";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";
import { Skeleton } from "@/components/ui/skeleton";
import { logout, logoutEverywhere } from "@/lib/actions/auth";
import { requireUser } from "@/lib/session";
import { roleNames } from "@/lib/user";

export const metadata: Metadata = { title: "Profile" };

async function Details() {
  const user = await requireUser();

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} size="large" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <h2 className="max-w-full text-card font-semibold break-words">
            {user.name}
          </h2>
          <Badge tone="brand">{roleNames[user.role]}</Badge>
        </div>
      </div>
      <ProfileForm user={user} />
    </Card>
  );
}

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Your details, password and devices.">Profile</PageTitle>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <SafeArea title="We could not load your details">
          <Suspense fallback={<Skeleton className="h-120 rounded-card" />}>
            <Details />
          </Suspense>
        </SafeArea>
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-5">
            <h2 className="text-card font-semibold">Change password</h2>
            <PasswordForm />
          </Card>
          <Card className="flex flex-col gap-5">
            <h2 className="text-card font-semibold">Log out</h2>
            <div className="flex flex-wrap gap-3">
              <form action={logout}>
                <SubmitButton variant="secondary">
                  <LogOut size={20} aria-hidden />
                  Log out here
                </SubmitButton>
              </form>
              <form action={logoutEverywhere}>
                <SubmitButton variant="danger-outline">
                  <LogOut size={20} aria-hidden />
                  Log out on all devices
                </SubmitButton>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
