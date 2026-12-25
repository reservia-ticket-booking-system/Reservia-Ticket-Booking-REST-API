import { eventTypes } from "@/components/events/event-types";
import type { SalesStats } from "@/lib/api/types";
import { formatDay, formatHour, formatMoney } from "@/lib/format";
import { toWeek } from "@/lib/week";
import { ChartCard } from "./chart-card";
import { DonutChart } from "./donut-chart";
import { DotChart } from "./dot-chart";
import { HeatGrid } from "./heat-grid";
import { LineChart } from "./line-chart";

function dayName(date: string) {
  return formatDay(`${date}T00:00:00+06:00`);
}

export function SalesCharts({ stats }: { stats: SalesStats }) {
  const { salesPerDay, ticketsByType, busyHours, priceVsSales, totals } = stats;
  const days = salesPerDay.map((day) => ({
    label: dayName(day.date),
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
                  dayName(day.date),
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
      <ChartCard
        title="Tickets by type"
        text="Which kind of event people pick"
        heads={["Type", "Tickets"]}
        rows={ticketsByType.map(({ type, tickets }) => [
          eventTypes[type].name,
          tickets,
        ])}
        className="xl:col-span-4"
      >
        <DonutChart counts={ticketsByType} />
      </ChartCard>
      <ChartCard
        title="When people book"
        text="Confirmed bookings by day and hour"
        heads={["Day and hour", "Bookings"]}
        rows={toWeek(busyHours).flatMap(({ name, hours }) =>
          hours.flatMap((count, hour) =>
            count > 0 ? [[`${name}, ${formatHour(hour)}`, count]] : [],
          ),
        )}
        className="xl:col-span-6"
      >
        <HeatGrid busyHours={busyHours} />
      </ChartCard>
      <ChartCard
        title="Price and tickets sold"
        text="One mark is one event"
        heads={["Event", "Price", "Sold", "Seats"]}
        rows={priceVsSales.map((event) => [
          event.name,
          formatMoney(event.price),
          event.ticketsSold,
          event.capacity,
        ])}
        className="xl:col-span-6"
      >
        <DotChart points={priceVsSales} />
      </ChartCard>
    </div>
  );
}
