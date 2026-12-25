import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { SeatWall } from "./seat-wall";

type AuthFrameProps = {
  headline: ReactNode;
  title: string;
  text?: ReactNode;
  children: ReactNode;
};

export function AuthFrame({ headline, title, text, children }: AuthFrameProps) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <header className="hidden flex-col justify-between gap-12 overflow-hidden bg-brand p-12 text-on-brand lg:flex">
        <Logo className="self-start" />
        <SeatWall />
        <p className="font-display text-headline font-bold">{headline}</p>
      </header>
      <main
        id="content"
        className="mx-auto flex w-full max-w-120 flex-col gap-6 px-4 py-8 lg:max-w-136 lg:justify-center lg:px-8 lg:py-12"
      >
        <Logo className="self-start lg:hidden" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-title font-bold">{title}</h1>
          {text && <p className="text-ink-muted">{text}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
