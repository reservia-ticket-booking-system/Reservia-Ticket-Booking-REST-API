"use client";

import { Circle, CircleCheck } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { PasswordField } from "@/components/ui/password-field";
import { passwordRules } from "@/lib/validation";

type NewPasswordFieldProps = {
  label: string;
  name: string;
  error?: string;
};

export function NewPasswordField(props: NewPasswordFieldProps) {
  const [password, setPassword] = useState("");

  useLayoutEffect(() => () => setPassword(""), []);

  return (
    <div className="flex flex-col gap-3">
      <PasswordField
        {...props}
        autoComplete="new-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-label">
        {passwordRules.map(({ label, test }) => {
          const isMet = test(password);
          const Icon = isMet ? CircleCheck : Circle;
          return (
            <li
              key={label}
              className={`flex items-center gap-1.5 ${isMet ? "text-success" : "text-ink-muted"}`}
            >
              <Icon size={16} aria-hidden />
              {label}
              {isMet && <span className="sr-only">, done</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
