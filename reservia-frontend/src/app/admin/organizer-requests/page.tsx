import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OrganizerRequestList } from "@/components/admin/organizer-request-list";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { RefreshEvery } from "@/components/ui/refresh-every";
import type { RequestStatus } from "@/lib/api/types";
import { getOrganizerRequests } from "@/lib/organizer-requests";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { requestStatuses } from "@/lib/request-status";
import { requireRole } from "@/lib/session";

type RequestsPageProps = PageProps<"/admin/organizer-requests">;

export const metadata: Metadata = { title: "Organizer requests" };

const path = "/admin/organizer-requests";
const tabs = Object.keys(requestStatuses) as RequestStatus[];

async function RequestArea({ searchParams }: RequestsPageProps) {
  const params = await searchParams;
  const status = tabs.find((name) => name === firstOf(params.status));
  const page = readPage(params.page);

  await requireRole("admin");
  const query = new URLSearchParams({ limit: "10", page: String(page) });
  if (status) query.set("status", status);
  const { requests, meta } = await getOrganizerRequests(query.toString());
  if (page > 1 && requests.length === 0) {
    redirect(linkWith(path, { status, page: meta.totalPages }));
  }

  return (
    <>
      <nav aria-label="Request states" className="flex flex-wrap gap-2">
        <ChipLink active={!status} href={path}>
          All
        </ChipLink>
        {tabs.map((name) => (
          <ChipLink
            key={name}
            active={name === status}
            href={linkWith(path, { status: name })}
          >
            {requestStatuses[name].name}
          </ChipLink>
        ))}
      </nav>
      <OrganizerRequestList requests={requests} />
      {requests.length > 0 && (
        <Pages
          meta={meta}
          linkTo={(number) => linkWith(path, { status, page: number })}
        />
      )}
    </>
  );
}

export default function OrganizerRequestsPage(props: RequestsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Customers who want to sell tickets. Newest first.">
        Organizer requests
      </PageTitle>
      <SafeArea title="We could not load the requests">
        <Suspense fallback={<ListSkeleton />}>
          <RequestArea {...props} />
        </Suspense>
      </SafeArea>
      <RefreshEvery seconds={60} />
    </div>
  );
}
