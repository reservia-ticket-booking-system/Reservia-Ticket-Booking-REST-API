import { ArrowRight, Hourglass, OctagonX, Store } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StateTile } from "@/components/states/state-tile";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { formatMoment } from "@/lib/format";
import { getMyOrganizerRequest } from "@/lib/organizer-requests";
import { getSession, requireUser } from "@/lib/session";
import { SellForm } from "./sell-form";

const next = `?next=${encodeURIComponent("/sell")}`;

function VisitorPanel() {
  return (
    <StateTile
      tone="brand"
      icon={Store}
      title="Start with an account"
      text="Make a free account first. The form comes right after it."
    >
      <Link href={`/register${next}`} className={buttonStyles()}>
        <ArrowRight size={20} aria-hidden />
        Apply now
      </Link>
      <Link href={`/login${next}`} className={buttonStyles("secondary")}>
        I have an account
      </Link>
    </StateTile>
  );
}

async function CustomerPanel() {
  const [user, request] = await Promise.all([
    requireUser(),
    getMyOrganizerRequest(),
  ]);

  if (request?.status === "pending") {
    return (
      <StateTile
        tone="warning"
        icon={Hourglass}
        title="We have your request"
        text={`${request.organizationName}, sent ${formatMoment(request.createdAt)}. We read it and send the answer to ${user.email}.`}
      />
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-section font-semibold">Apply as an organizer</h2>
      {request?.status === "rejected" && (
        <Notice
          tone="danger"
          icon={OctagonX}
          title="We could not accept your last request"
        >
          {request.rejectReason} You can change it and send it again.
        </Notice>
      )}
      <SellForm phoneNumber={user.phoneNumber} last={request} />
    </Card>
  );
}

export async function SellPanel() {
  const session = await getSession();
  if (!session) return <VisitorPanel />;
  if (session.role === "customer") return <CustomerPanel />;
  if (session.role === "organizer") redirect("/organizer");

  return (
    <StateTile
      tone="neutral"
      icon={Store}
      title="You are an admin"
      text="Here customers ask to sell tickets. You answer them in the admin panel."
    >
      <Link href="/admin/organizer-requests" className={buttonStyles()}>
        Organizer requests
      </Link>
    </StateTile>
  );
}
