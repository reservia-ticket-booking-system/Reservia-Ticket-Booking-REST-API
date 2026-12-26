"use client";

import { useOptimistic, useState, useTransition } from "react";
import { keptForm } from "@/components/forms/kept-form";
import { Switch } from "@/components/ui/switch";
import { setOnSale } from "@/lib/actions/events";

type OnSaleSwitchProps = {
  eventId: number;
  name: string;
  isOnSale: boolean;
  showLabel?: boolean;
};

export function OnSaleSwitch({
  eventId,
  name,
  isOnSale,
  showLabel = false,
}: OnSaleSwitchProps) {
  const [isPending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(isOnSale);
  const [problem, setProblem] = useState("");

  function change(next: boolean) {
    startTransition(async () => {
      setShown(next);
      const { error } = await setOnSale(eventId, next).catch(keptForm);
      setProblem(error?.title ?? "");
    });
  }

  return (
    <div>
      <Switch
        label={showLabel ? "On sale" : `${name} is on sale`}
        hideLabel={!showLabel}
        checked={shown}
        aria-busy={isPending || undefined}
        onChange={(event) => change(event.target.checked)}
      />
      {problem && (
        <p role="alert" className="text-label text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
