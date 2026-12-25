import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboard() {
  return (
    <>
      <h1 className="font-display text-title font-bold">Dashboard</h1>
      <p className="mt-2 text-ink-muted">Bookings, payments and users show here.</p>
    </>
  );
}
