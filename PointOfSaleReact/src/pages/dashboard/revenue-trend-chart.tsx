import moment from "moment";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useQuery } from "@tanstack/react-query";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatRs, formatRsCompact } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  ISO_DATE,
  rangeLabel,
  spanDays,
  type DashboardRange,
  type DateWindow,
} from "@/pages/dashboard/range";
import {
  getRevenueTrend,
  type T_RevenuePoint,
  type T_TrendBucket,
} from "@/pages/dashboard/service/service";
import { DashboardCard } from "./dashboard-card";
import { getCardStatus } from "./card-status";

const chartConfig = {
  revenue: { label: "Revenue", color: "var(--primary)" },
} satisfies ChartConfig;

/** Short windows get a point per day, long ones per week or month. */
const bucketFor = (days: number): T_TrendBucket =>
  days <= 45 ? "day" : days <= 180 ? "week" : "month";

/** A one-day window can't draw a line, so show the last 7 days instead. */
const MIN_DAYS = 7;

function chartWindow(range: DashboardRange): DateWindow & { widened: boolean } {
  if (spanDays(range) >= MIN_DAYS) {
    return { from: range.from, to: range.to, widened: false };
  }
  return {
    from: moment(range.to)
      .subtract(MIN_DAYS - 1, "days")
      .format(ISO_DATE),
    to: range.to,
    widened: true,
  };
}

/** Does this bucket touch the window? (works even if the API sends extra days) */
function inWindow(
  rawDate: string,
  bucket: T_TrendBucket,
  win: DateWindow,
): boolean {
  if (bucket === "month") {
    const start = moment(`${String(rawDate).slice(0, 7)}-01`);
    const end = start.clone().endOf("month");
    return end.format(ISO_DATE) >= win.from && start.format(ISO_DATE) <= win.to;
  }
  const start = String(rawDate).slice(0, 10);
  if (bucket === "week") {
    const end = moment(start).add(6, "days").format(ISO_DATE);
    return end >= win.from && start <= win.to;
  }
  return start >= win.from && start <= win.to;
}

const formatLabel = (value: string, bucket: T_TrendBucket) => {
  const date = moment(
    bucket === "month" ? `${value.slice(0, 7)}-01` : value.slice(0, 10),
  );
  if (!date.isValid()) return value;
  return bucket === "month" ? date.format("MMM YY") : date.format("D MMM");
};

type RevenueTrendChartProps = {
  range: DashboardRange;
  className?: string;
};

/** Revenue over time, for whatever range the dashboard picker is on. */
export function RevenueTrendChart({
  range,
  className,
}: RevenueTrendChartProps) {
  const win = chartWindow(range);
  const bucket = bucketFor(spanDays(win));

  const trendQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_REVENUE_TREND, bucket, win.from, win.to],
    queryFn: () => getRevenueTrend(bucket, { from: win.from, to: win.to }),
    placeholderData: (previous) => previous,
  });

  const points: T_RevenuePoint[] = (trendQuery.data?.data ?? []).filter(
    (point) => inWindow(point.date, bucket, win),
  );
  const revenue = points.reduce((sum, point) => sum + point.revenue, 0);
  const bills = points.reduce((sum, point) => sum + point.bills, 0);

  return (
    <DashboardCard
      title="Revenue Trend"
      question="Is business growing?"
      status={getCardStatus(trendQuery, points.length === 0)}
      onRetry={() => void trendQuery.refetch()}
      className={className}
      skeleton={<Skeleton className="h-[260px] w-full" />}
      footer={
        <span>
          {formatRs(revenue)} · {formatNumber(bills)} bills ·{" "}
          {win.widened ? "Last 7 days" : rangeLabel(range)}
        </span>
      }
    >
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[260px] w-full"
      >
        <AreaChart accessibilityLayer data={points}>
          <defs>
            <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-revenue)"
                stopOpacity={0.6}
              />
              <stop
                offset="95%"
                stopColor="var(--color-revenue)"
                stopOpacity={0.05}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={(value) => formatLabel(String(value), bucket)}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tickFormatter={(value) => formatRsCompact(Number(value))}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(value) => formatLabel(String(value), bucket)}
                indicator="dot"
              />
            }
          />
          <Area
            dataKey="revenue"
            type="monotone"
            fill="url(#fillRevenue)"
            stroke="var(--color-revenue)"
          />
        </AreaChart>
      </ChartContainer>
    </DashboardCard>
  );
}
