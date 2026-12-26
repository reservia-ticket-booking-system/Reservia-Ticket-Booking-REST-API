import type { CSSProperties } from "react";
import styles from "./rolling-number.module.css";

export function RollingNumber({ children }: { children: string | number }) {
  return Array.from(String(children), (letter, place) => {
    const digit = Number.parseInt(letter, 10);
    if (Number.isNaN(digit)) return letter;
    return (
      <span
        key={`${place} ${letter}`}
        data-before={(digit + 9) % 10}
        data-after={(digit + 1) % 10}
        style={{ "--place": place } as CSSProperties}
        className={styles.digit}
      >
        {letter}
      </span>
    );
  });
}
