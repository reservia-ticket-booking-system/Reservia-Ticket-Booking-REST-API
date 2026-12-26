import { isChatOn } from "@/lib/chat-state";
import { getSession } from "@/lib/session";
import { ChatLauncher } from "./chat-launcher";

export async function ChatArea() {
  const session = await getSession();
  if (session && session.role !== "customer") return null;
  if (!(await isChatOn().catch(() => false))) return null;

  return (
    <ChatLauncher
      key={session?.userId ?? "visitor"}
      isCustomer={session !== null}
    />
  );
}
