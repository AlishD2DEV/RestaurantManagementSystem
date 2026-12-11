import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatRs } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  RANGE_BADGE,
  rangeKey,
  rangeParams,
  type DashboardRange,
} from "@/pages/dashboard/range";
import { getSalesByHour } from "@/pages/dashboard/service/service";
import { DashboardCard } from "./dashboard-card";
import { getCardStatus } from "./card-status";

const chartConfig = {
  bills: { label: "Bills", color: "var(--primary)" },
} satisfies ChartConfig;

/** 0 -> "12 AM", 13 -> "1 PM". */
const formatHour = (hour: number) => {
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display} ${suffix}`;
};

type SalesByHourChartProps = {
  range: DashboardRange;
  className?: string;
};

/** When are we busiest? Useful for deciding who works which shift. */
export function SalesByHourChart({ range, className }: SalesByHourChartProps) {
  const hourQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SALES_BY_HOUR, ...rangeKey(range)],
    queryFn: () => getSalesByHour(rangeParams(range)),
  });

  const data = hourQuery.data?.data ?? [];
  const peak = data.reduce(
    (best, bucket) => (bucket.bills > best.bills ? bucket : best),
    { hour: 0, bills: 0, revenue: 0 },
  );

  return (
    <DashboardCard
      title="Busiest Hours"
      question="When are we busiest?"
      status={getCardStatus(hourQuery, peak.bills === 0)}
      onRetry={() => void hourQuery.refetch()}
      badge={RANGE_BADGE}
      className={className}
      skeleton={<Skeleton className="h-[260px] w-full" />}
      footer={
        <span>
          Peak at {formatHour(peak.hour)} · {formatNumber(peak.bills)} bills ·{" "}
          {formatRs(peak.revenue)}
        </span>
      }
    >
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[260px] w-full"
      >
        <BarChart accessibilityLayer data={data}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="hour"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={8}
            interval={1}
            tickFormatter={formatHour}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={32}
            allowDecimals={false}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(value) => formatHour(Number(value))}
                indicator="dot"
              />
            }
          />
          <Bar dataKey="bills" fill="var(--color-bills)" radius={4} />
        </BarChart>
      </ChartContainer>
    </DashboardCard>
  );
}
