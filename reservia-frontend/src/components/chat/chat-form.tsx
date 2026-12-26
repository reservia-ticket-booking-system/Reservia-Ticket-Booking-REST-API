"use client";

import { Send } from "lucide-react";
import type { KeyboardEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { rules } from "@/lib/rules";

type ChatFormProps = {
  field: RefObject<HTMLTextAreaElement | null>;
  draft: string;
  onDraft: (draft: string) => void;
  onAsk: (question: string) => void;
  isWaiting: boolean;
  hint: string | null;
};

export function ChatForm({
  field,
  draft,
  onDraft,
  onAsk,
  isWaiting,
  hint,
}: ChatFormProps) {
  function send() {
    const question = draft.trim();
    if (!question || isWaiting) return;
    onDraft("");
    onAsk(question);
  }

  function sendOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form action={send} className="flex flex-col gap-2 p-4 pt-3">
      {hint && <p className="text-label text-ink-muted">{hint}</p>}
      <div className="flex items-end gap-1 rounded-control border border-line-strong p-1 has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-focus">
        <textarea
          ref={field}
          value={draft}
          rows={1}
          maxLength={rules.questionLetters}
          enterKeyHint="send"
          aria-label="Your question"
          placeholder="Ask something"
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={sendOnEnter}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-base text-ink outline-none placeholder:text-ink-muted"
        />
        <Button type="submit" size="icon" loading={isWaiting} aria-label="Send">
          {!isWaiting && <Send size={20} aria-hidden />}
        </Button>
      </div>
    </form>
  );
}
