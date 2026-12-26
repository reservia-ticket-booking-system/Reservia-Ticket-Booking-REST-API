"use client";

import { OctagonX } from "lucide-react";
import { useId, useLayoutEffect, useState } from "react";

const places = [0, 1, 2, 3, 4, 5];

export function CodeField({ error }: { error?: string }) {
  const id = useId();
  const [code, setCode] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  useLayoutEffect(() => () => setCode(""), []);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-semibold">
        6-digit code
      </label>
      <div className="relative w-fit">
        <div aria-hidden className="flex gap-2">
          {places.map((place) => {
            const isNext = isFocused && place === Math.min(code.length, 5);
            return (
              <span
                key={place}
                className={`grid h-14 w-12 place-items-center rounded-control border bg-surface font-mono text-section font-semibold ${error ? "border-danger" : isNext ? "border-brand ring-2 ring-brand" : "border-line-strong"}`}
              >
                {code[place]}
              </span>
            );
          })}
        </div>
        <input
          id={id}
          name="code"
          value={code}
          onChange={(event) =>
            setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
          }
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="absolute inset-0 cursor-text opacity-0"
        />
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="flex items-center gap-1.5 text-label text-danger"
        >
          <OctagonX size={16} aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
