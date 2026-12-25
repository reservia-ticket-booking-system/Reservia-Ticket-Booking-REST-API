"use client";

import { RotateCcw, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

const checkEvery = 4000;
const shortestCheck = 600;

function wait(time: number) {
  return new Promise((done) => setTimeout(done, time));
}

async function siteAnswers() {
  try {
    await fetch("/favicon.ico", { method: "HEAD", cache: "no-store" });
    return true;
  } catch {
    return false;
  }
}

export function OfflineNotice() {
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [checking, startCheck] = useTransition();

  async function check() {
    if (!(await siteAnswers())) return;
    setOffline(false);
    router.refresh();
  }

  function tryAgain() {
    startCheck(async () => {
      await Promise.all([check(), wait(shortestCheck)]);
    });
  }

  const checkAlone = useEffectEvent(check);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    window.addEventListener("offline", goOffline);
    return () => window.removeEventListener("offline", goOffline);
  }, []);

  useEffect(() => {
    if (!offline) return;
    const checkNow = () => checkAlone();
    const timer = setInterval(checkNow, checkEvery);
    window.addEventListener("online", checkNow);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", checkNow);
    };
  }, [offline]);

  if (!offline) return null;

  return (
    <div className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-lg rounded-card shadow-raised motion-safe:animate-dialog-in lg:bottom-6">
      <Notice
        urgent
        tone="neutral"
        icon={WifiOff}
        title="No internet"
        action={
          <Button
            variant="secondary"
            loading={checking}
            onClick={tryAgain}
            className="max-sm:w-full"
          >
            {!checking && <RotateCcw size={20} aria-hidden />}
            Try again
          </Button>
        }
      >
        We try again by ourselves.
      </Notice>
    </div>
  );
}
