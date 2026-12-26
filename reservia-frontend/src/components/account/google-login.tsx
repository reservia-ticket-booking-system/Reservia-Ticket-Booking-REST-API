import { connection } from "next/server";
import { Suspense } from "react";
import type { GoogleLabel } from "@/lib/google-button";
import { GoogleButton } from "./google-button";
import type { NextPage } from "./next-page";
import { OrDivider } from "./or-divider";

type GoogleLoginProps = { text: GoogleLabel; next: NextPage };

async function ButtonWhenSetUp(props: GoogleLoginProps) {
  await connection();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  return clientId ? <GoogleButton clientId={clientId} {...props} /> : null;
}

function EmptyPlace() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-11" />
      <OrDivider />
    </div>
  );
}

export function GoogleLogin(props: GoogleLoginProps) {
  return (
    <Suspense fallback={<EmptyPlace />}>
      <ButtonWhenSetUp {...props} />
    </Suspense>
  );
}
