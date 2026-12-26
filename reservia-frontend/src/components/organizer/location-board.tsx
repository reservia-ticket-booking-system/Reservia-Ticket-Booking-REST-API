"use client";

import { Map, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { StateTile } from "@/components/states/state-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { deleteLocation } from "@/lib/actions/locations";
import type { Location } from "@/lib/api/types";
import { LocationForm } from "./location-form";

type LocationBoardProps = {
  locations: Location[];
  cities: string[];
  canAdd?: boolean;
};

export function LocationBoard({
  locations,
  cities,
  canAdd = true,
}: LocationBoardProps) {
  const [chosenId, setChosenId] = useState<number | null>(null);
  const chosen = locations.find(({ id }) => id === chosenId) ?? null;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      {locations.length > 0 ? (
        <ul className="grid gap-6 sm:grid-cols-2">
          {locations.map((location) => (
            <li key={location.id}>
              <Card
                className={`flex h-full flex-col gap-4 ${location === chosen ? "ring-2 ring-brand" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden
                    className="grid size-13 place-items-center rounded-control bg-surface-raised"
                  >
                    <Map size={24} />
                  </span>
                  <Badge tone={location.isActive ? "success" : "neutral"}>
                    {location.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex-1">
                  <h2 className="text-card font-semibold break-words">
                    {location.name}
                  </h2>
                  <p className="text-label break-words text-ink-muted">
                    {location.address}, {location.city}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="secondary"
                    aria-label={`Edit ${location.name}`}
                    onClick={() => setChosenId(location.id)}
                  >
                    <Pencil size={20} aria-hidden />
                    Edit
                  </Button>
                  <ConfirmDialog
                    title="Delete this location?"
                    text={`${location.name} goes away from the list.`}
                    yes="Yes, delete"
                    no="Keep it"
                    icon={Trash2}
                    action={() => deleteLocation(location.id)}
                    trigger={
                      <Button
                        variant="secondary"
                        size="icon"
                        aria-label={`Delete ${location.name}`}
                        title="Delete"
                        className="text-danger!"
                      >
                        <Trash2 size={20} aria-hidden />
                      </Button>
                    }
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <StateTile
          tone="brand"
          icon={Map}
          picture="place"
          title="No location yet"
          text={
            canAdd
              ? "Save your first place. Then you can make an event there."
              : "Organizers add the places of their events."
          }
        />
      )}
      <div className="xl:sticky xl:top-10">
        {canAdd || chosen ? (
          <LocationForm
            key={chosen?.id ?? "new"}
            location={chosen}
            cities={cities}
            onClose={() => setChosenId(null)}
          />
        ) : (
          <p className="hidden text-label text-ink-muted xl:block">
            Press “Edit” to change a location here.
          </p>
        )}
      </div>
    </div>
  );
}
