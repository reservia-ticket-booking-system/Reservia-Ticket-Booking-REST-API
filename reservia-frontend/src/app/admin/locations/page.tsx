import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LocationBoard } from "@/components/organizer/location-board";
import { ListSkeleton } from "@/components/states/event-skeletons";
import { SafeArea } from "@/components/states/safe-area";
import { ChipLink } from "@/components/ui/chip-link";
import { PageTitle } from "@/components/ui/page-title";
import { Pages } from "@/components/ui/pages";
import { getCities } from "@/lib/events";
import { firstOf, linkWith, readPage } from "@/lib/own-event-views";
import { getAllLocations } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

type LocationsPageProps = PageProps<"/admin/locations">;

export const metadata: Metadata = { title: "Locations" };

const path = "/admin/locations";

async function LocationArea({ searchParams }: LocationsPageProps) {
  const params = await searchParams;
  const page = readPage(params.page);
  await requireRole("admin");
  const cities = await getCities();
  const city = cities.find((name) => name === firstOf(params.city));

  const query = new URLSearchParams({ limit: "12", page: String(page) });
  if (city) query.set("city", city);
  const { locations, meta } = await getAllLocations(query.toString());
  if (page > 1 && locations.length === 0) {
    redirect(linkWith(path, { city, page: meta.totalPages }));
  }

  return (
    <>
      <nav aria-label="City" className="flex flex-wrap gap-2">
        <ChipLink href={path} active={!city}>
          All cities
        </ChipLink>
        {cities.map((name) => (
          <ChipLink
            key={name}
            href={linkWith(path, { city: name })}
            active={name === city}
          >
            {name}
          </ChipLink>
        ))}
      </nav>
      <LocationBoard locations={locations} cities={cities} canAdd={false} />
      {locations.length > 0 && (
        <Pages
          meta={meta}
          linkTo={(number) => linkWith(path, { city, page: number })}
        />
      )}
    </>
  );
}

export default function AllLocationsPage(props: LocationsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="From every organizer.">Locations</PageTitle>
      <SafeArea title="We could not load the locations">
        <Suspense fallback={<ListSkeleton />}>
          <LocationArea {...props} />
        </Suspense>
      </SafeArea>
    </div>
  );
}
