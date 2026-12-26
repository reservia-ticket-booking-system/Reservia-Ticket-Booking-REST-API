import { Map } from "lucide-react";
import Link from "next/link";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";

export default function AdminNotFound() {
  return (
    <StateTile
      heading="h1"
      tone="neutral"
      icon={Map}
      picture="compass"
      title="Nothing here"
      text="This does not exist, or somebody deleted it."
    >
      <Link href="/admin" className={buttonStyles()}>
        Dashboard
      </Link>
    </StateTile>
  );
}
