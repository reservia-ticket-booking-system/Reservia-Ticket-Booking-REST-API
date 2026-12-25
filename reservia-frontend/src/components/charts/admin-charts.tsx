import { Undo2 } from "lucide-react";
import { toneIcons } from "@/components/ui/tone";
import type { AdminStats, PaymentStatus } from "@/lib/api/types";
import { formatChartDay, formatMoney } from "@/lib/format";
import { paymentStatuses } from "@/lib/payment-status";
import { ChartCard } from "./chart-card";
import { LineChart } from "./line-chart";
import { BusyHoursCard, PricesCard, TypesCard } from "./sales-cards";
import { StateBars } from "./state-bars";

const stateOrder: PaymentStatus[] = [
  "completed",
  "pending",
  "rejected",
  "refund_due",
  "refunded",
  "failed",
];

function MoneyCard({ stats }: { stats: AdminStats }) {
  const { salesPerDay, totals } = stats;
  const highest = Math.max(...salesPerDay.map(({ revenue }) => revenue));
  const unit = highest >= 10000 ? 1000 : 1;
  const days = salesPerDay.map((day) => ({
    label: formatChartDay(day.date),
    value: day.revenue / unit,
    words: `${formatMoney(day.revenue)} · ${day.bookings} ${day.bookings === 1 ? "booking" : "bookings"}`,
  }));

  return (
    <ChartCard
      title="Money in per day"
      text={`${unit === 1 ? "Taka" : "Thousand taka"}, ${days[0].label} to ${days[days.length - 1].label}`}
      heads={["Day", "Money in", "Bookings", "Tickets"]}
      rows={
        totals.bookings > 0
          ? salesPerDay
              .map((day) => [
                formatChartDay(day.date),
                formatMoney(day.revenue),
                day.bookings,
                day.tickets,
              ])
              .reverse()
          : []
      }
      className="xl:col-span-8"
    >
      <LineChart label="Money in per day" points={days} tone="success" />
    </ChartCard>
  );
}

function PaymentStatesCard({ stats }: { stats: AdminStats }) {
  const states = stateOrder.flatMap((status) => {
    const found = stats.paymentsByStatus.find((one) => one.status === status);
    return found && (status !== "failed" || found.count > 0) ? [found] : [];
  });
  const total = states.reduce((sum, { count }) => sum + count, 0);

  return (
    <ChartCard
      title="Payments by state"
      text={`${total.toLocaleString("en-IN")} ${total === 1 ? "payment" : "payments"} in ${stats.days} days`}
      heads={["State", "Payments", "Money"]}
      rows={
        total > 0
          ? states.map(({ status, count, amount }) => [
              paymentStatuses[status].name,
              count,
              formatMoney(amount),
            ])
          : []
      }
      className="xl:col-span-6"
    >
      <StateBars
        bars={states.map(({ status, count, amount }) => {
          const { name, tone } = paymentStatuses[status];
          return {
            name,
            tone,
            count,
            note: formatMoney(amount),
            icon: status === "refund_due" ? Undo2 : toneIcons[tone],
          };
        })}
      />
    </ChartCard>
  );
}

function NewUsersCard({ stats }: { stats: AdminStats }) {
  const days = stats.newUsersPerDay.map(({ date, users }) => ({
    label: formatChartDay(date),
    value: users,
    words: `${users} new ${users === 1 ? "user" : "users"}`,
  }));

  return (
    <ChartCard
      title="New users per day"
      text={`People, ${days[0].label} to ${days[days.length - 1].label}`}
      heads={["Day", "New users"]}
      rows={
        days.some(({ value }) => value > 0)
          ? days.map(({ label, value }) => [label, value]).reverse()
          : []
      }
      className="xl:col-span-6"
    >
      <LineChart label="New users per day" points={days} />
    </ChartCard>
  );
}

export function AdminCharts({ stats }: { stats: AdminStats }) {
  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <MoneyCard stats={stats} />
      <TypesCard stats={stats} className="xl:col-span-4" />
      <PaymentStatesCard stats={stats} />
      <NewUsersCard stats={stats} />
      <BusyHoursCard stats={stats} className="xl:col-span-6" />
      <PricesCard stats={stats} className="xl:col-span-6" />
    </div>
  );
}
