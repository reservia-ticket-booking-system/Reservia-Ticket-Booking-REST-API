import { Map } from "lucide-react";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export default function CustomerNotFound() {
  return (
    <StateTile
      heading="h1"
      tone="neutral"
      icon={Map}
      picture="compass"
      title="Nothing here"
      text="This does not exist, or it belongs to another account."
    >
      <Link href="/bookings" className={buttonStyles()}>
        My bookings
      </Link>
    </StateTile>
  );
}
