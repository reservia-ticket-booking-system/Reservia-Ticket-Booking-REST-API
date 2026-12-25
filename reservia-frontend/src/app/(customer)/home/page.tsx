import type { Metadata } from "next";

export const metadata: Metadata = { title: "Home" };

export default function CustomerHome() {
  return (
    <>
      <h1 className="font-display text-title font-bold">Home</h1>
      <p className="mt-2 text-ink-muted">Your next event and new events show here.</p>
    </>
  );
}
