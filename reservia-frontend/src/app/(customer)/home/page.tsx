import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { WaitingPayment } from "@/components/booking/waiting-payment";
import { EventShelf } from "@/components/events/event-shelf";
import { TypeLinks } from "@/components/events/type-links";
import { SafeArea } from "@/components/states/safe-area";
import { NextEvent } from "@/components/tickets/next-event";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { greeting } from "@/lib/format";
import { getCurrentUser, requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Home" };

async function Welcome() {
  await requireRole("customer");
  const user = await getCurrentUser();
  if (!user) redirect("/login?reason=ended");

  const hello = greeting(new Date());

  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono text-xs font-semibold tracking-[0.15em] text-brand-ink uppercase">
        {hello}
      </p>
      <h1 className="font-display text-headline font-bold tracking-tight break-words">
        Hi {user.name.split(" ")[0]}, <br />
        where to {hello === "Good evening" ? "tonight" : "today"}?
      </h1>
    </div>
  );
}

export default function CustomerHome() {
  return (
    <div className="flex flex-col gap-10">
      <Suspense fallback={<Skeleton className="h-36 max-w-2xl" />}>
        <Welcome />
      </Suspense>

      <Form
        action="/events"
        className="grid gap-3 rounded-card bg-surface p-4 shadow-card sm:grid-cols-[1fr_auto_auto] sm:items-end"
      >
        <TextField
          label="Event name"
          name="search"
          type="search"
          icon={Search}
          maxLength={100}
        />
        <TextField label="From" name="from" type="date" />
        <Button type="submit" className="h-13!">
          <Search size={20} aria-hidden />
          Search
        </Button>
      </Form>

      <SafeArea title="We could not load your bookings">
        <Suspense fallback={<Skeleton className="h-80 rounded-card" />}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <NextEvent />
            </div>
            <WaitingPayment />
          </div>
        </Suspense>
      </SafeArea>

      <EventShelf
        title="Coming soon"
        query="limit=3&sort=soonest"
        seeAll="/events"
        empty="New events come soon."
      />

      <section className="flex flex-col gap-5">
        <h2 className="text-section font-semibold">What do you like?</h2>
        <TypeLinks />
      </section>

      <EventShelf
        title="Popular now"
        query="limit=3&sort=popular"
        seeAll="/events?sort=popular"
        empty="New events come soon."
      />
    </div>
  );
}
