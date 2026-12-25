import { eventTypes } from "@/components/events/event-types";
import type { SalesStats } from "@/lib/api/types";
import { formatHour, formatMoney } from "@/lib/format";
import { toWeek } from "@/lib/week";
import { ChartCard } from "./chart-card";
import { DonutChart } from "./donut-chart";
import { DotChart } from "./dot-chart";
import { HeatGrid } from "./heat-grid";

type SalesCardProps = { stats: SalesStats; className?: string };

export function TypesCard({ stats, className }: SalesCardProps) {
  return (
    <ChartCard
      title="Tickets by type"
      text="Which kind of event people pick"
      heads={["Type", "Tickets"]}
      rows={stats.ticketsByType.map(({ type, tickets }) => [
        eventTypes[type].name,
        tickets,
      ])}
      className={className}
    >
      <DonutChart counts={stats.ticketsByType} />
    </ChartCard>
  );
}

export function BusyHoursCard({ stats, className }: SalesCardProps) {
  return (
    <ChartCard
      title="When people book"
      text="Confirmed bookings by day and hour"
      heads={["Day and hour", "Bookings"]}
      rows={toWeek(stats.busyHours).flatMap(({ name, hours }) =>
        hours.flatMap((count, hour) =>
          count > 0 ? [[`${name}, ${formatHour(hour)}`, count]] : [],
        ),
      )}
      className={className}
    >
      <HeatGrid busyHours={stats.busyHours} />
    </ChartCard>
  );
}

export function PricesCard({ stats, className }: SalesCardProps) {
  return (
    <ChartCard
      title="Price and tickets sold"
      text="One mark is one event"
      heads={["Event", "Price", "Sold", "Seats"]}
      rows={stats.priceVsSales.map((event) => [
        event.name,
        formatMoney(event.price),
        event.ticketsSold,
        event.capacity,
      ])}
      className={className}
    >
      <DotChart points={stats.priceVsSales} />
    </ChartCard>
  );
}
