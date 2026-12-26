"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChatReplyView } from "./chat-reply";
import styles from "./chat.module.css";
import type { Talk } from "./use-talk";

type ChatLogProps = {
  talk: Talk;
  isCustomer: boolean;
  onAsk: (question: string) => void;
  note: ReactNode;
};

const space = 16;

const examples = [
  { text: "What is on this week?" },
  { text: "How do I pay?" },
  { text: "Where is my ticket?", onlyCustomer: true },
  { text: "Can I cancel?" },
];

export function ChatLog({ talk, isCustomer, onAsk, note }: ChatLogProps) {
  const log = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  const { turns, isWaiting } = talk;

  useEffect(() => {
    if (!log.current || !newest.current) return;
    log.current.scrollTop = newest.current.offsetTop - space;
  }, [turns]);

  const open = examples.filter(
    ({ text, onlyCustomer }) =>
      (isCustomer || !onlyCustomer) &&
      !turns.some(({ question }) => question === text),
  );

  return (
    <div
      ref={log}
      role="log"
      aria-label="Talk"
      tabIndex={0}
      className="relative flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4 -outline-offset-3 motion-safe:scroll-smooth"
    >
      <p className="max-w-[85%] self-start rounded-card rounded-bl-sm bg-surface-raised px-4 py-3">
        Hi! I can find events and explain things, in Bangla or English. I cannot
        book, pay or cancel for you.
      </p>
      {note}
      {turns.map((turn, index) => (
        <div
          key={index}
          ref={index === turns.length - 1 ? newest : undefined}
          className="flex flex-col gap-3"
        >
          <p
            className={`max-w-[85%] self-end rounded-card rounded-br-sm bg-brand px-4 py-3 wrap-anywhere whitespace-pre-line text-on-brand ${styles.question}`}
          >
            <span className="sr-only">You: </span>
            {turn.question}
          </p>
          <ChatReplyView
            reply={turn.reply}
            isCustomer={isCustomer}
            onRetry={() => onAsk(turn.question)}
          />
        </div>
      ))}
      {!isWaiting && open.length > 0 && (
        <ul aria-label="Examples" className="flex flex-wrap gap-2">
          {open.map(({ text }) => (
            <li key={text}>
              <button
                type="button"
                onClick={() => onAsk(text)}
                className="h-12 cursor-pointer rounded-full border border-line-strong bg-surface px-4 text-label font-semibold transition-colors duration-150 hover:bg-surface-raised"
              >
                {text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
