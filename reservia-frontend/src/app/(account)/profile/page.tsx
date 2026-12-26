import { IdCard, Lock, LogOut, MonitorSmartphone } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordForm } from "@/components/account/password-form";
import { ProfileForm } from "@/components/account/profile-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { ProfileCard } from "@/components/profile/profile-card";
import { ProfileHero } from "@/components/profile/profile-hero";
import { SafeArea } from "@/components/states/safe-area";
import { Skeleton } from "@/components/ui/skeleton";
import { logout, logoutEverywhere } from "@/lib/actions/auth";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

async function Hero() {
  return <ProfileHero user={await requireUser()} />;
}

async function Details() {
  return <ProfileForm user={await requireUser()} />;
}

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <SafeArea title="We could not load your name">
        <Suspense
          fallback={<Skeleton className="h-56 rounded-card sm:h-72 lg:h-110" />}
        >
          <Hero />
        </Suspense>
      </SafeArea>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <ProfileCard
          number={1}
          tone="brand"
          title="Your details"
          icon={IdCard}
          picture="details"
        >
          <SafeArea title="We could not load your details">
            <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
              <Details />
            </Suspense>
          </SafeArea>
        </ProfileCard>
        <ProfileCard
          number={2}
          tone="warning"
          title="Change password"
          icon={Lock}
          picture="lock"
        >
          <PasswordForm />
        </ProfileCard>
        <ProfileCard
          number={3}
          tone="success"
          title="Log out"
          icon={MonitorSmartphone}
          picture="devices"
          isWide
        >
          <div className="flex flex-col items-start gap-5">
            <p className="text-ink-muted">
              Did you log in on a phone or computer that is not yours? Log out
              everywhere.
            </p>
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
          </div>
        </ProfileCard>
      </div>
    </div>
  );
}
