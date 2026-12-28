"use client";

import { usePathname } from "next/navigation";
import { lazy, Suspense, useRef, useState } from "react";
import { neededRole } from "@/lib/access";
import { hasChat } from "@/lib/chat";
import { ChatMark } from "./chat-mark";
import styles from "./chat.module.css";
import { useTalk } from "./use-talk";

const loadPanel = () => import("./chat-panel");
const ChatPanel = lazy(async () => ({ default: (await loadPanel()).ChatPanel }));
const smallScreen = "(width < 48rem)";

type Opened = { on: string; isFull: boolean };

export function ChatLauncher({ isCustomer }: { isCustomer: boolean }) {
  const pathname = usePathname();
  const opener = useRef<HTMLButtonElement>(null);
  const talk = useTalk();
  const [isLoaded, setLoaded] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);

  const isShown = hasChat(pathname);
  const isOpen =
    isShown && opened !== null && (!opened.isFull || opened.on === pathname);
  const hasBar =
    neededRole(pathname) !== null || /^\/events\/\d+\/?$/.test(pathname);

  async function open() {
    const panel = await loadPanel().catch(() => null);
    if (!panel) return;
    setLoaded(true);
    setOpened({
      on: pathname,
      isFull: window.matchMedia(smallScreen).matches,
    });
  }

  return (
    <>
      {isShown && (
        <>
          <div aria-hidden className="h-20 shrink-0 lg:hidden" />
          <button
            ref={opener}
            type="button"
            aria-label="Ask the assistant"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onClick={open}
            onPointerEnter={() => void loadPanel().catch(() => null)}
            className={`fixed right-4 z-30 cursor-pointer rounded-card drop-shadow-lg lg:right-6 lg:bottom-6 ${hasBar ? "bottom-24" : "bottom-4"} ${isOpen ? "invisible" : ""} ${styles.opener}`}
          >
            <ChatMark />
          </button>
        </>
      )}
      {isLoaded && (
        <Suspense>
          <ChatPanel
            open={isOpen}
            isFull={opened?.isFull ?? false}
            onClose={() => setOpened(null)}
            returnTo={opener}
            talk={talk}
            isCustomer={isCustomer}
          />
        </Suspense>
      )}
    </>
  );
}
