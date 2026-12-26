"use client";

import { ArrowRight, RotateCcw, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TypeMark } from "@/components/events/type-mark";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { messageFor } from "@/lib/api/messages";
import {
  pagesNamedIn,
  type ChatAnswer,
  type ChatEvent,
  type ChatReply,
} from "@/lib/chat";
import { formatDate, formatMoney } from "@/lib/format";
import styles from "./chat.module.css";

const usedUp = ["CHAT_LIMIT", "CHAT_USED_UP"];
const loginEnded = ["SESSION_ENDED", "UNAUTHORIZED"];
const noRetry = [...usedUp, ...loginEnded, "CHAT_OFF", "ACCOUNT_DISABLED"];

const bubble = `max-w-[85%] self-start rounded-card rounded-bl-sm bg-surface-raised px-4 py-3 ${styles.answer}`;

function Thinking() {
  return (
    <p className={`flex gap-1.5 ${bubble}`}>
      <span className="sr-only">The assistant is writing.</span>
      {[0, 160, 320].map((delay) => (
        <span
          key={delay}
          aria-hidden
          style={{ animationDelay: `${delay}ms` }}
          className={`my-1 size-4 rounded-sm bg-accent ${styles.seat}`}
        />
      ))}
    </p>
  );
}

function EventLink({ event }: { event: ChatEvent }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex items-center gap-3 rounded-control border border-line p-3 transition-colors duration-150 perspective-[400px] hover:bg-surface-raised"
    >
      <span className="transition-transform duration-280 motion-safe:group-hover:rotate-y-180">
        <TypeMark type={event.type} size="large" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold wrap-anywhere">{event.name}</span>
        <span className="block text-label text-ink-muted">
          {formatDate(event.startsAt)} ·{" "}
          {event.pricePerTicket > 0 ? formatMoney(event.pricePerTicket) : "Free"}
        </span>
      </span>
      <ArrowRight size={20} aria-hidden className="shrink-0" />
    </Link>
  );
}

function Answer({ answer }: { answer: ChatAnswer }) {
  const pages = pagesNamedIn(answer.text);

  return (
    <>
      <p className={`wrap-anywhere whitespace-pre-line ${bubble}`}>
        <span className="sr-only">Assistant: </span>
        {answer.text}
      </p>
      {answer.events.length > 0 && (
        <ul className={`flex flex-col gap-2 ${styles.answer}`}>
          {answer.events.map((event) => (
            <li key={event.id}>
              <EventLink event={event} />
            </li>
          ))}
        </ul>
      )}
      {pages.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {pages.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className={buttonStyles("secondary")}>
                {label}
                <ArrowRight size={20} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type ProblemProps = {
  code: string;
  isCustomer: boolean;
  onRetry: () => void;
};

function Problem({ code, isCustomer, onRetry }: ProblemProps) {
  const pathname = usePathname();
  const { title, text } = messageFor(code);
  const hasEnded = loginEnded.includes(code);
  const canLogIn = hasEnded || (!isCustomer && usedUp.includes(code));

  return (
    <div
      className={`flex flex-col items-start gap-3 rounded-card rounded-bl-sm bg-warning-soft px-4 py-3 ${styles.answer}`}
    >
      <div className="text-label">
        <p className="text-button font-semibold">{title}</p>
        <p>{text}</p>
      </div>
      {canLogIn && (
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className={buttonStyles("secondary")}
        >
          <User size={20} aria-hidden />
          {hasEnded ? "Log in" : "Log in to ask more"}
        </Link>
      )}
      {!noRetry.includes(code) && (
        <Button variant="secondary" onClick={onRetry}>
          <RotateCcw size={20} aria-hidden />
          Try again
        </Button>
      )}
    </div>
  );
}

type ChatReplyViewProps = {
  reply?: ChatReply;
  isCustomer: boolean;
  onRetry: () => void;
};

export function ChatReplyView({
  reply,
  isCustomer,
  onRetry,
}: ChatReplyViewProps) {
  if (!reply) return <Thinking />;
  if ("answer" in reply) return <Answer answer={reply.answer} />;
  return (
    <Problem code={reply.problem} isCustomer={isCustomer} onRetry={onRetry} />
  );
}
