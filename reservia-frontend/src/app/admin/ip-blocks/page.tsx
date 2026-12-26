import type { Metadata } from "next";
import { Suspense } from "react";
import { BlockIpForm } from "@/components/admin/block-ip-form";
import { BlockList } from "@/components/admin/block-list";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { PageTitle } from "@/components/ui/page-title";
import { RefreshEvery } from "@/components/ui/refresh-every";
import { getIpBlocks } from "@/lib/ip-blocks";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "IP blocks" };

async function Blocks() {
  await requireRole("admin");
  return <BlockList blocks={await getIpBlocks()} />;
}

export default function IpBlocksPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Addresses that cannot reach Reservia.">
        IP blocks
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
        <SafeArea title="We could not load the blocked addresses">
          <Suspense fallback={<ListSkeleton />}>
            <Blocks />
          </Suspense>
        </SafeArea>
        <BlockIpForm />
      </div>
      <RefreshEvery seconds={60} />
    </div>
  );
}
