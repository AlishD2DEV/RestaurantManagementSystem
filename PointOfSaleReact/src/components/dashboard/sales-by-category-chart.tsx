import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatPercent, formatRs, formatRsCompact } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  RANGE_BADGE,
  rangeKey,
  rangeParams,
  type DashboardRange,
} from "@/pages/dashboard/range";
import {
  getSalesByCategory,
  type T_CategorySales,
} from "@/pages/dashboard/service/service";
import {
  ListRows,
  TOP_N,
  type ListRowData,
} from "@/pages/dashboard/action-list-card";
import { DashboardCard } from "@/pages/dashboard/dashboard-card";
import { getCardStatus } from "@/pages/dashboard/card-status";
import { ViewAllPopover } from "@/pages/dashboard/view-all-popover";

const chartConfig = {
  revenue: {
    label: "Revenue",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

type SalesByCategoryChartProps = {
  range: DashboardRange;
  className?: string;
};

/** Which categories earn the most? Top 5 here, the rest under "View all". */
export function SalesByCategoryChart({
  range,
  className,
}: SalesByCategoryChartProps) {
  const categoryQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SALES_BY_CATEGORY, ...rangeKey(range)],
    queryFn: () => getSalesByCategory(rangeParams(range)),
  });

  const sorted = [...(categoryQuery.data?.data ?? [])].sort(
    (a, b) => b.revenue - a.revenue,
  );
  const top = sorted.slice(0, TOP_N);
  const best = sorted[0];

  const allRows: ListRowData[] = sorted.map((category) => ({
    id: category.id,
    title: category.name,
    subtitle: formatRs(category.revenue),
    badge: formatPercent(category.share),
  }));

  return (
    <DashboardCard
      title="Sales by Category"
      question="Which categories earn the most?"
      status={getCardStatus(categoryQuery, sorted.length === 0)}
      onRetry={() => void categoryQuery.refetch()}
      badge={range ? undefined : RANGE_BADGE}
      className={className}
      skeleton={<Skeleton className="h-[260px] w-full" />}
      footer={
        <>
          <span className="min-w-0 truncate">
            {best ? `Top: ${best.name} · ${formatPercent(best.share)}` : ""}
          </span>
          {sorted.length > TOP_N && (
            <ViewAllPopover title="All categories" count={sorted.length}>
              <ListRows rows={allRows} />
            </ViewAllPopover>
          )}
        </>
      }
    >
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[260px] w-full"
      >
        <BarChart
          accessibilityLayer
          data={top}
          layout="vertical"
          margin={{ left: 0, right: 56 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={88}
            tickFormatter={(value) => truncate(String(value), 12)}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideLabel
                indicator="dot"
                formatter={(value, _name, item) => {
                  const row = item.payload as T_CategorySales | undefined;
                  return (
                    <div className="flex w-full flex-col gap-0.5">
                      <span className="font-medium">{row?.name}</span>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">Revenue</span>
                        <span className="font-medium tabular-nums">
                          {formatRs(Number(value))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground">Share</span>
                        <span className="font-medium tabular-nums">
                          {formatPercent(row?.share ?? 0)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
            }
          />
          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4}>
            <LabelList
              dataKey="revenue"
              position="right"
              offset={8}
              className="fill-foreground"
              fontSize={12}
              formatter={(value: unknown) => formatRsCompact(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </DashboardCard>
  );
}
