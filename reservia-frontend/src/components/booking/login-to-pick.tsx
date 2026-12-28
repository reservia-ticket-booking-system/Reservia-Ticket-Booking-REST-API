import { LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import type { RefObject } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/dialog";
import { rules } from "@/lib/rules";

export function loginLink(eventId: number, page: "login" | "register" = "login") {
  return `/${page}?next=${encodeURIComponent(`/events/${eventId}/seats`)}`;
}

type LoginToPickProps = {
  eventId: number;
  seatNumber: string;
  isOpen: boolean;
  onClose: () => void;
  returnTo: RefObject<HTMLElement | null>;
};

export function LoginToPick({
  eventId,
  seatNumber,
  isOpen,
  onClose,
  returnTo,
}: LoginToPickProps) {
  return (
    <Dialog
      title={`Seat ${seatNumber} is free`}
      description={`Log in, then tap it again on this map. We keep it for ${rules.holdMinutes} minutes while you pay.`}
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      returnTo={returnTo}
    >
      <Link
        href={loginLink(eventId)}
        onClick={onClose}
        className={`${buttonStyles()} flex-1`}
      >
        <LogIn size={20} aria-hidden />
        Log in
      </Link>
      <Link
        href={loginLink(eventId, "register")}
        onClick={onClose}
        className={`${buttonStyles("secondary")} flex-1`}
      >
        <UserPlus size={20} aria-hidden />
        New account
      </Link>
    </Dialog>
  );
}
