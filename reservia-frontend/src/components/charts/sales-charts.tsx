import type { SalesStats } from "@/lib/api/types";
import { formatChartDay, formatMoney } from "@/lib/format";
import { ChartCard } from "./chart-card";
import { LineChart } from "./line-chart";
import { BusyHoursCard, PricesCard, TypesCard } from "./sales-cards";

export function SalesCharts({ stats }: { stats: SalesStats }) {
  const { salesPerDay, totals } = stats;
  const days = salesPerDay.map((day) => ({
    label: formatChartDay(day.date),
    value: day.tickets,
    words: `${day.tickets} ${day.tickets === 1 ? "ticket" : "tickets"} · ${formatMoney(day.revenue)}`,
  }));

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <ChartCard
        title="Tickets sold per day"
        text={`Tickets, ${days[0].label} to ${days[days.length - 1].label}`}
        heads={["Day", "Tickets", "Bookings", "Money in"]}
        rows={
          totals.tickets > 0
            ? salesPerDay
                .map((day) => [
                  formatChartDay(day.date),
                  day.tickets,
                  day.bookings,
                  formatMoney(day.revenue),
                ])
                .reverse()
            : []
        }
        className="xl:col-span-8"
      >
        <LineChart label="Tickets sold per day" points={days} />
      </ChartCard>
      <TypesCard stats={stats} className="xl:col-span-4" />
      <BusyHoursCard stats={stats} className="xl:col-span-6" />
      <PricesCard stats={stats} className="xl:col-span-6" />
    </div>
  );
}
