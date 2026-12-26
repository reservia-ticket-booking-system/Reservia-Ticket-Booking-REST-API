import { Map } from "lucide-react";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export default function OrganizerNotFound() {
  return (
    <StateTile
      heading="h1"
      tone="neutral"
      icon={Map}
      picture="compass"
      title="Nothing here"
      text="This event does not exist, or it belongs to another organizer."
    >
      <Link href="/organizer/events" className={buttonStyles()}>
        My events
      </Link>
    </StateTile>
  );
}
