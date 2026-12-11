"use client"

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Loader2 } from "lucide-react";

import {
  Card,
  CardAction,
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
import { getSalesByCategory } from "@/pages/dashboard/service/service";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const chartConfig = {
  revenue: {
    label: "Revenue",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

/**
 * Category revenue surface — bar chart inside its own card with a
 * ToggleGroup range control (Day / Week / Month) and a table twin that
 * survives chart overflow by staying compact.
 */
export function SalesByCategoryTable() {
  const [range, setRange] = useState<"day" | "week" | "month">("month");

  const query = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SALES_BY_CATEGORY, range],
    queryFn: () => getSalesByCategory(),
    placeholderData: (prev) => prev,
  });

  const data = query.data?.data ?? [];

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Sales by Category</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Which categories bring in the money
          </span>
          <span className="@[540px]/card:hidden">Revenue per category</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={range}
            onValueChange={(v) => v && setRange(v as "day" | "week" | "month")}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-3! @[767px]/card:flex"
          >
            <ToggleGroupItem value="day">Day</ToggleGroupItem>
            <ToggleGroupItem value="week">Week</ToggleGroupItem>
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4 px-2 pt-4 sm:px-6 sm:pt-6">
        {query.isLoading ? (
          <div className="flex h-[250px] items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            No sales recorded yet
          </div>
        ) : data.length > 8 ? (
          <>
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[300px] w-full"
            >
              <BarChart data={data}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={16}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(value) => `Rs.${Number(value).toLocaleString()}`}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      formatter={(value, name) => {
                        const row = data.find((item) => item.name === name);
                        const share = row?.share ?? 0;
                        return (
                          <div className="flex w-full items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                              {String(name)}
                            </span>
                            <span className="font-medium tabular-nums">
                              Rs. {Number(value).toLocaleString()} ({share}%)
                            </span>
                          </div>
                        );
                      }}
                    />
                  }
                />
                <Bar dataKey="revenue" fill="var(--color-revenue)" radius={6} />
              </BarChart>
            </ChartContainer>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-muted-foreground">
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 px-3">Revenue</th>
                    <th className="py-2 px-3">Share %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((row) => (
                    <tr key={row.id} className="border-t py-2">
                      <td className="py-2 pr-3 font-medium">{row.name}</td>
                      <td className="py-2 px-3 tabular-nums">
                        Rs. {row.revenue.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 tabular-nums">{row.share}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 px-3">Revenue</th>
                  <th className="py-2 px-3">Share %</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.id} className="border-t py-2">
                    <td className="py-2 pr-3 font-medium">{row.name}</td>
                    <td className="py-2 px-3 tabular-nums">
                      Rs. {row.revenue.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 tabular-nums">{row.share}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
