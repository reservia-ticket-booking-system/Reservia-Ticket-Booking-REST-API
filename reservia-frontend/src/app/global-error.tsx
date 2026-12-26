"use client";

import { House, RotateCcw } from "lucide-react";
import Link from "next/link";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { StateTile } from "@/components/states/state-tile";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

function supportNumber(error: unknown) {
  if (error instanceof Error && "digest" in error) return String(error.digest);
  return null;
}

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const number = supportNumber(error);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <title>Something broke | Reservia</title>
        <ThemeProvider>
          <main className="page-width flex flex-1 flex-col justify-center gap-8 py-12">
            <p className="font-display text-2xl font-bold">Reservia</p>
            <StateTile
              heading="h1"
              tone="danger"
              title="Something broke"
              text="We could not open Reservia. Try again in a moment."
            >
              <Button onClick={() => retry()}>
                <RotateCcw size={20} aria-hidden />
                Try again
              </Button>
              <Link href="/" className={buttonStyles("secondary")}>
                <House size={20} aria-hidden />
                Go home
              </Link>
            </StateTile>
            {number && (
              <p className="text-center text-label text-ink-muted">
                Number for support:{" "}
                <span className="font-mono text-ink">{number}</span>
              </p>
            )}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
