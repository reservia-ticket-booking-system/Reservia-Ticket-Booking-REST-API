import { Countdown } from "@/components/ui/countdown";
import { Notice } from "@/components/ui/notice";
import type { FormState } from "@/lib/form-state";

export function FormError({ error }: { error: FormState["error"] }) {
  if (!error) return null;

  return (
    <Notice tone="danger" title={error.title} urgent>
      {error.text}
      {error.seconds && (
        <>
          {" "}
          Try again in <Countdown key={error.seconds} seconds={error.seconds} />.
        </>
      )}
    </Notice>
  );
}
