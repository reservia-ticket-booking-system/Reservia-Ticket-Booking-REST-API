import { LogOut, Store } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/forms/submit-button";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { logout } from "@/lib/actions/auth";
import { getSession } from "@/lib/session";
import { waitingOrganizer } from "@/lib/waiting-email";
import { SellSteps } from "./sell-steps";

export async function SellPanel() {
  const session = await getSession();
  if (!session) return <SellSteps waitingEmail={await waitingOrganizer()} />;
  if (session.role === "organizer") redirect("/organizer");
  if (session.role === "admin") redirect("/admin/organizer-requests");

  return (
    <StateTile
      tone="neutral"
      icon={Store}
      title="Organizers have their own account"
      text="You are logged in as a customer. Log out, then apply with the email of your organization."
    >
      <Link href="/events" className={buttonStyles("secondary")}>
        Back to the events
      </Link>
      <form action={logout}>
        <SubmitButton>
          <LogOut size={20} aria-hidden />
          Log out
        </SubmitButton>
      </form>
    </StateTile>
  );
}
