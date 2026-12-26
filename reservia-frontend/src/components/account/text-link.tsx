import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonStyles } from "@/components/ui/button-styles";

export function TextLink({
  className = "",
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link className={`${buttonStyles("plain")} ${className}`} {...props} />
  );
}
