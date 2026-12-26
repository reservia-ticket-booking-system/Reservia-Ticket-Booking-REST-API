"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Button } from "./button";
import { TextField } from "./text-field";

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  "type" | "icon" | "end"
>;

export function PasswordField(props: PasswordFieldProps) {
  const [isShown, setIsShown] = useState(false);
  const Icon = isShown ? EyeOff : Eye;

  return (
    <TextField
      {...props}
      type={isShown ? "text" : "password"}
      icon={Lock}
      end={
        <Button
          variant="plain"
          size="icon"
          aria-label={isShown ? "Hide password" : "Show password"}
          onClick={() => setIsShown(!isShown)}
          className="text-ink"
        >
          <Icon size={20} aria-hidden />
        </Button>
      }
    />
  );
}
