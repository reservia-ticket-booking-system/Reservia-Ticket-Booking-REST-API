"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StateTile } from "./state-tile";

export function ErrorState({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="page-width py-12">
      <title>Something broke | Reservia</title>
      <StateTile
        heading="h1"
        tone="danger"
        title="Something broke"
        text="We could not load this page. Try again in a moment."
      >
        <Button variant="secondary" onClick={() => retry()}>
          <RotateCcw size={20} aria-hidden />
          Try again
        </Button>
      </StateTile>
    </div>
  );
}
