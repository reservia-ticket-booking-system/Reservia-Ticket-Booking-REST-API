import type { ReactNode } from "react";

type PageTitleProps = {
  children: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
};

export function PageTitle({ children, text, action }: PageTitleProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-title font-bold break-words">
          {children}
        </h1>
        {text && <p className="text-ink-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
