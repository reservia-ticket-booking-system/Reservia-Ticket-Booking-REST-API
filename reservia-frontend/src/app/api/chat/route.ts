import { callApi, isApiError } from "@/lib/api/client";
import { eventsNamedIn, type ChatReply } from "@/lib/chat";
import { findEvents } from "@/lib/events";
import { problemOf } from "@/lib/form-state";
import { getSession, visitorIp } from "@/lib/session";

const longestWait = 30_000;

function reply(body: ChatReply, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function getOpenEvents() {
  return (await findEvents("limit=40")).events;
}

export async function POST(request: Request) {
  if (request.headers.get("content-type") !== "application/json") {
    return reply({ problem: "INVALID_VALUES" }, 415);
  }
  const body = await request.json().catch(() => null);
  const session = await getSession();

  try {
    const { data } = await callApi<{ text: string; questionsLeft: number }>(
      "/chat",
      {
        method: "POST",
        body: { messages: body?.messages },
        token: session?.token,
        visitorIp: await visitorIp(),
        longestWait,
      },
    );
    const events = await getOpenEvents().catch(() => []);
    return reply({
      answer: {
        text: data.text,
        questionsLeft: data.questionsLeft,
        events: eventsNamedIn(data.text, events),
      },
    });
  } catch (error) {
    if (!isApiError(error)) throw error;
    return reply({ problem: problemOf(error).code }, 409);
  }
}
