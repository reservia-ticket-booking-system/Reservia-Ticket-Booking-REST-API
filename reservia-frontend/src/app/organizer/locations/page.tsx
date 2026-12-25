import type { Metadata } from "next";
import { Suspense } from "react";
import { LocationBoard } from "@/components/organizer/location-board";
import { FormSkeleton } from "@/components/states/form-skeleton";
import { PageTitle } from "@/components/ui/page-title";
import { getPlaces } from "@/lib/events";
import { getMyLocations } from "@/lib/own-events";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Locations" };

async function Locations() {
  await requireRole("organizer");
  const [locations, places] = await Promise.all([
    getMyLocations(),
    getPlaces(),
  ]);
  const cities = [...new Set(places.map(({ city }) => city))].sort();

  return <LocationBoard locations={locations} cities={cities} />;
}

export default function LocationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle text="Places where your events happen.">Locations</PageTitle>
      <Suspense fallback={<FormSkeleton />}>
        <Locations />
      </Suspense>
    </div>
  );
}
