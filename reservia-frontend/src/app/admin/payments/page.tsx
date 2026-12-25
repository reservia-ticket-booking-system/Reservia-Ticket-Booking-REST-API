import {
  CircleCheck,
  OctagonX,
  Search,
  TriangleAlert,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MessageCheck } from "@/components/admin/message-check";
import { PaymentList } from "@/components/admin/payment-list";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { Button } from "@/components/ui/button";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { RefreshEvery } from "@/components/ui/refresh-every";
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { TextField } from "@/components/ui/text-field";
import type { PaymentStatus } from "@/lib/api/types";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { paymentStatuses } from "@/lib/payment-status";
import { countPayments, getPayments } from "@/lib/payments";
import { requireRole } from "@/lib/session";

type PaymentsPageProps = PageProps<"/admin/payments">;

export const metadata: Metadata = { title: "Payments" };

const path = "/admin/payments";
const tabs = [
  "pending",
  "completed",
  "rejected",
  "refund_due",
  "refunded",
] as const;

const tiles: { status: PaymentStatus; icon: LucideIcon }[] = [
  { status: "pending", icon: TriangleAlert },
  { status: "refund_due", icon: Undo2 },
  { status: "completed", icon: CircleCheck },
  { status: "rejected", icon: OctagonX },
];

async function Tile({ status, icon }: (typeof tiles)[number]) {
  await requireRole("admin");
  const { tone, name } = paymentStatuses[status];
  return (
    <StatTile
      tone={tone}
      icon={icon}
      label={name}
      value={await countPayments(status)}
    />
  );
}

async function PaymentArea({ searchParams }: PaymentsPageProps) {
  const params = await searchParams;
  const status = tabs.find((name) => name === firstOf(params.status));
  const typed = firstOf(params.search).replace(/[^\w+-]/g, "");
  const search = typed.length >= 3 ? typed.slice(0, 100) : "";
  const page = readPage(params.page);

  await requireRole("admin");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  const { payments, meta } = await getPayments(query.toString());
  if (page > 1 && payments.length === 0) {
    redirect(linkWith(path, { status, search, page: meta.totalPages }));
  }

  return (
    <>
      <Form action={path} className="flex flex-wrap items-end gap-3">
        <TextField
          key={search}
          label="Transaction ID or bKash number"
          name="search"
          type="search"
          icon={Search}
          minLength={3}
          maxLength={100}
          autoComplete="off"
          defaultValue={search}
          className="flex-1 basis-56"
        />
        <Button type="submit" variant="secondary" className="h-13!">
          Search
        </Button>
      </Form>
      <nav aria-label="Payment states" className="flex flex-wrap gap-2">
        <ChipLink active={!status} href={linkWith(path, { search })}>
          All
        </ChipLink>
        {tabs.map((name) => (
          <ChipLink
            key={name}
            active={name === status}
            href={linkWith(path, { status: name, search })}
          >
            {paymentStatuses[name].name}
          </ChipLink>
        ))}
      </nav>
      <PaymentList payments={payments} />
      {payments.length > 0 && (
        <Pages
          meta={meta}
          linkTo={(number) => linkWith(path, { status, search, page: number })}
        />
      )}
    </>
  );
}

export default function PaymentsPage(props: PaymentsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Newest first.">Payments</PageTitle>
      <SafeArea title="We could not count the payments">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {tiles.map((tile) => (
            <Suspense
              key={tile.status}
              fallback={<Skeleton className="h-40 rounded-card" />}
            >
              <Tile {...tile} />
            </Suspense>
          ))}
        </div>
      </SafeArea>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <SafeArea title="We could not load the payments">
            <Suspense fallback={<ListSkeleton />}>
              <PaymentArea {...props} />
            </Suspense>
          </SafeArea>
        </div>
        <MessageCheck />
      </div>
      <RefreshEvery seconds={30} />
    </div>
  );
}
