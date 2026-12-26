import { Badge } from "@/components/ui/badge";
import type { User } from "@/lib/api/types";
import { initials, roleNames } from "@/lib/user";
import { UserRound } from "lucide-react";
import { Picture } from "@/components/picture/picture";
import styles from "./profile.module.css";

export function ProfileHero({ user }: { user: User }) {
  const words = user.name.trim().split(/\s+/);
  const role = roleNames[user.role];

  return (
    <header className="grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col items-start gap-4">
        <h1 className="text-card font-semibold text-ink-muted">Profile</h1>
        <p className="max-w-full font-display text-headline font-bold tracking-tight break-words">
          {words.map((word, index) => (
            <span key={index}>
              {index > 0 && " "}
              <span
                className={`inline-block max-w-full ${styles.word}`}
                style={{ "--word": index } as React.CSSProperties}
              >
                {word}
              </span>
            </span>
          ))}
        </p>
        <Badge tone="brand" icon={UserRound}>
          {role}
        </Badge>
      </div>
      <Picture
        name="pass"
        facts={{ name: user.name, role }}
        className="-mt-8 h-64 sm:h-80 lg:-mt-10 lg:h-120"
        instead={
          <span className="grid size-18 place-items-center rounded-full bg-accent text-2xl font-bold text-on-accent lg:size-28 lg:text-4xl">
            {initials(user.name)}
          </span>
        }
      />
    </header>
  );
}
