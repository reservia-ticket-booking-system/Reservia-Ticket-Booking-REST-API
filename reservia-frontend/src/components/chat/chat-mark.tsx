import { MessageSquareText, Ticket } from "lucide-react";
import { Slab } from "@/components/motion/slab";
import styles from "./chat.module.css";

export function ChatMark() {
  return (
    <span aria-hidden className="block size-14 perspective-[420px]">
      <Slab
        className={`size-14 ${styles.mark}`}
        edge="bg-brand-ink"
        front={
          <span className="grid size-full place-items-center bg-brand text-on-brand">
            <MessageSquareText size={26} />
          </span>
        }
        back={
          <span className="grid size-full place-items-center bg-ink text-bg">
            <Ticket size={26} />
          </span>
        }
      />
    </span>
  );
}
