import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Loader2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getSalesByHour } from "@/pages/dashboard/service/service";

const chartConfig = {
  bills: {
    label: "Bills",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

/** 0 -> "12 AM", 13 -> "1 PM". */
const formatHour = (hour: number) => {
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display} ${suffix}`;
};

/**
 * Bill count per hour of the day.
 *
 * The busiest hours stand out at a glance, which is what a shop owner
 * wants to know when planning staffing.
 */
export function SalesByHourChart() {
  const hourQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SALES_BY_HOUR],
    queryFn: () => getSalesByHour(),
  });

  const data = hourQuery.data?.data ?? [];

  // The peak hour is worth calling out separately.
  const peak = data.reduce(
    (best, bucket) => (bucket.bills > best.bills ? bucket : best),
    { hour: 0, bills: 0, revenue: 0 },
  );

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Busiest Hours</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            {peak.bills > 0
              ? `Peak at ${formatHour(peak.hour)} with ${peak.bills} bills`
              : "Bills by hour of the day"}
          </span>
          <span className="@[540px]/card:hidden">Bills by hour</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {hourQuery.isLoading ? (
          <div className="flex h-[250px] items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px] w-full"
          >
            <BarChart data={data}>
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
        )}
      </CardContent>
    </Card>
  );
}
