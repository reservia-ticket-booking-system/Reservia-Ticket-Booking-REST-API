"use client";

import { RotateCcw } from "lucide-react";
import { catchError, type ErrorInfo } from "next/error";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

function AreaProblem({ title }: { title: string }, { retry }: ErrorInfo) {
  return (
    <Notice
      tone="danger"
      title={title}
      action={
        <Button variant="secondary" onClick={() => retry()}>
          <RotateCcw size={20} aria-hidden />
          Try again
        </Button>
      }
    >
      Try again in a moment.
    </Notice>
  );
}

export const SafeArea = catchError(AreaProblem);
