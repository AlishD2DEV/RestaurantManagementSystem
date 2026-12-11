import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Loader2,
  ReceiptIndianRupee,
  TrendingUp,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  getDashboardSummary,
} from "@/pages/dashboard/service/service";
import { rangeKey, type DashboardRange } from "@/pages/dashboard/range";

/**
 * The headline numbers: today, this month and all time.
 *
 * Today's figure carries the day-on-day change, because that is the
 * number a shop owner checks first thing in the morning.
 */
export function SummaryCards({ range }: { range?: DashboardRange }) {
  const summaryQuery = useQuery({
    queryKey: [
      QUERY_KEYS.DASHBOARD_SUMMARY,
      ...(range ? rangeKey(range) : []),
    ],
    queryFn: () => getDashboardSummary(),
  });

  const summary = summaryQuery.data?.data;
  const change = summary?.changeVsYesterday ?? null;
  const isUp = change !== null && change >= 0;

  if (summaryQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {["today", "month", "alltime", "avg"].map((key) => (
          <Card key={key}>
            <CardContent className="flex h-[96px] items-center justify-center">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <ReceiptIndianRupee className="size-3.5" />
            Today&apos;s Revenue
          </CardDescription>
          <CardTitle className="text-xl font-semibold tabular-nums">
            Rs. {(summary?.today.revenue ?? 0).toLocaleString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1.5 text-sm">
            {change === null ? (
              <span className="text-muted-foreground">
                {summary?.today.bills ?? 0} bill
                {summary?.today.bills === 1 ? "" : "s"} so far
              </span>
            ) : (
              <>
                <span
                  className={`flex items-center gap-0.5 font-medium ${
                    isUp ? "text-green-600" : "text-destructive"
                  }`}
                >
                  {isUp ? (
                    <ArrowUpRight className="size-4" />
                  ) : (
                    <ArrowDownRight className="size-4" />
                  )}
                  {Math.abs(change)}%
                </span>
                <span className="text-muted-foreground">vs yesterday</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <CalendarRange className="size-3.5" />
            This Month
          </CardDescription>
          <CardTitle className="text-xl font-semibold tabular-nums">
            Rs. {(summary?.thisMonth.revenue ?? 0).toLocaleString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {summary?.thisMonth.bills ?? 0} bill
            {summary?.thisMonth.bills === 1 ? "" : "s"} this month
          </p>
        </CardContent>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <TrendingUp className="size-3.5" />
            LifeTime Revenue
          </CardDescription>
          <CardTitle className="text-xl font-semibold tabular-nums">
            Rs. {(summary?.allTime.revenue ?? 0).toLocaleString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Total Bills: {summary?.allTime.bills ?? 0}
          </p>
        </CardContent>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <ReceiptIndianRupee className="size-3.5" />
            Avg Bill Value
          </CardDescription>
          <CardTitle className="text-xl font-semibold tabular-nums">
            Rs. {(summary?.allTime.avgBillValue ?? 0).toLocaleString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Across {summary?.allTime.bills ?? 0} bills
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
