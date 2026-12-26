"use client";

import { useState } from "react";
import {
  messagesFor,
  type ChatMessage,
  type ChatReply,
  type ChatTurn,
} from "@/lib/chat";

async function send(messages: ChatMessage[]): Promise<ChatReply> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    return await response.json();
  } catch {
    return { problem: "SERVICE_UNAVAILABLE" };
  }
}

export type Talk = {
  turns: ChatTurn[];
  isWaiting: boolean;
  ask: (question: string) => Promise<void>;
};

export function useTalk(): Talk {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const isWaiting = turns.some(({ reply }) => !reply);

  async function ask(question: string) {
    if (isWaiting) return;
    const answered = turns.filter(({ reply }) => reply && "answer" in reply);
    setTurns([...answered, { question }]);
    const reply = await send(messagesFor(answered, question));
    setTurns([...answered, { question, reply }]);
  }

  return { turns, isWaiting, ask };
}
