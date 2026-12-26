"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { MessageSquareText, X } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { ChatForm } from "./chat-form";
import { ChatLog } from "./chat-log";
import styles from "./chat.module.css";
import type { Talk } from "./use-talk";

type ChatPanelProps = {
  open: boolean;
  isFull: boolean;
  onClose: () => void;
  returnTo: RefObject<HTMLElement | null>;
  talk: Talk;
  isCustomer: boolean;
};

const fewQuestions = 5;

export function ChatPanel({
  open,
  isFull,
  onClose,
  returnTo,
  talk,
  isCustomer,
}: ChatPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");

  const last = talk.turns.at(-1)?.reply;
  const left = last && "answer" in last ? last.answer.questionsLeft : null;

  function ask(question: string) {
    void talk.ask(question);
    if (!isFull) field.current?.focus();
  }

  return (
    <RadixDialog.Root
      open={open}
      modal={isFull}
      onOpenChange={(isOpen) => !isOpen && onClose()}
    >
      <RadixDialog.Portal>
        <RadixDialog.Content
          ref={panel}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (isFull ? panel : field).current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnTo.current?.focus();
          }}
          onInteractOutside={(event) => event.preventDefault()}
          className={`fixed inset-0 z-50 flex flex-col bg-surface text-ink outline-none md:inset-auto md:right-6 md:bottom-6 md:h-[min(40rem,calc(100dvh-3rem))] md:w-96 md:origin-bottom-right md:rounded-card md:border md:border-line md:shadow-raised ${styles.window}`}
        >
          <header className="flex items-center gap-3 border-b border-line py-2 pr-2 pl-5">
            <MessageSquareText size={20} aria-hidden />
            <RadixDialog.Title className="flex-1 font-semibold">
              Reservia assistant
            </RadixDialog.Title>
            <RadixDialog.Close asChild>
              <Button
                variant="plain"
                size="icon"
                aria-label="Close the assistant"
                className="text-ink"
              >
                <X size={20} aria-hidden />
              </Button>
            </RadixDialog.Close>
          </header>
          <ChatLog
            talk={talk}
            isCustomer={isCustomer}
            onAsk={ask}
            note={
              <RadixDialog.Description className="text-label text-ink-muted">
                Google’s AI writes the answers. They can be wrong.
                {isCustomer &&
                  " It sees your newest bookings, but not your name."}{" "}
                Do not write private things here.
              </RadixDialog.Description>
            }
          />
          <ChatForm
            field={field}
            draft={draft}
            onDraft={setDraft}
            onAsk={ask}
            isWaiting={talk.isWaiting}
            hint={
              left !== null && left <= fewQuestions
                ? `${left} ${left === 1 ? "question" : "questions"} left today`
                : null
            }
          />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
