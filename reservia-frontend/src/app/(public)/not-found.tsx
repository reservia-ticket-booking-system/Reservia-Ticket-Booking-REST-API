import { Map } from "lucide-react";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export default function PublicNotFound() {
  return (
    <div className="page-width pt-12">
      <StateTile
        heading="h1"
        tone="neutral"
        icon={Map}
        picture="compass"
        title="Event not found"
        text="This event was removed or never existed."
      >
        <Link href="/events" className={buttonStyles()}>
          Explore events
        </Link>
      </StateTile>
    </div>
  );
}
