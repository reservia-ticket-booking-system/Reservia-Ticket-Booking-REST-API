"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return { isDark, toggle: () => setTheme(isDark ? "light" : "dark") };
}

export function ThemeToggle() {
  const { toggle } = useThemeSwitch();

  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label="Switch between light and dark mode"
      onClick={toggle}
    >
      <Moon size={20} aria-hidden className="animate-flip-in dark:hidden" />
      <Sun
        size={20}
        aria-hidden
        className="hidden animate-flip-in dark:block"
      />
    </Button>
  );
}

const rowStyles =
  "flex h-12 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-button font-medium transition-colors duration-150 hover:bg-surface-raised";

export function ThemeRow() {
  const { toggle } = useThemeSwitch();

  return (
    <button
      type="button"
      onClick={toggle}
      className={`${rowStyles} text-ink-muted`}
    >
      <span className="contents dark:hidden">
        <Moon size={20} aria-hidden className="animate-flip-in" />
        Dark mode
      </span>
      <span className="hidden dark:contents">
        <Sun size={20} aria-hidden className="animate-flip-in" />
        Light mode
      </span>
    </button>
  );
}

export function ThemeSwitch() {
  const { isDark, toggle } = useThemeSwitch();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggle}
      className={`${rowStyles} group`}
    >
      <Moon size={20} aria-hidden />
      Dark mode
      <span className="ml-auto h-7.5 w-13 rounded-full bg-line-strong p-0.75 group-aria-checked:bg-brand">
        <span className="block size-6 rounded-full bg-surface group-aria-checked:translate-x-5.5" />
      </span>
    </button>
  );
}
