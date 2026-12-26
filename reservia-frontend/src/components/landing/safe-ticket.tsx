import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { QrCode } from "@/components/tickets/qr-code";
import { buttonStyles } from "@/components/ui/button-styles";
import { rules } from "@/lib/rules";
import { CodeDemo } from "./code-demo";

const samples = ["184 623", "907 215", "362 048", "551 730"];

export function SafeTicket() {
  return (
    <section className="page-width grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col items-start gap-5">
        <h2 className="font-display text-headline font-bold tracking-tight">
          A ticket nobody can copy.
        </h2>
        <p className="max-w-xl text-lg text-ink-muted">
          The code on your ticket changes every {rules.codeSeconds} seconds. A
          screenshot sent to a friend does not open the gate.
        </p>
        <Link href="/faq" className={buttonStyles("secondary")}>
          <ShieldCheck size={20} aria-hidden />
          See how it works
        </Link>
      </div>
      <CodeDemo
        codes={samples.map((sample) => (
          <QrCode
            key={sample}
            text={`RESERVIA SAMPLE ${sample}`}
            label="Sample code"
            className="size-46"
          />
        ))}
      />
    </section>
  );
}
