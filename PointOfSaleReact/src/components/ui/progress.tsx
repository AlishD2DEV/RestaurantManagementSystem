import { useQuery } from "@tanstack/react-query";
import { Loader2, TrendingUp, Wallet } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getProfitAndMargin } from "@/pages/dashboard/service/service";

/**
 * Gross profit and margin.
 *
 * The cost price lives on the batch a sale came from, so this is the real
 * margin, not the bill total minus a guessed cost.
 */
export function ProfitMarginCard() {
  const profitQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_PROFIT],
    queryFn: () => getProfitAndMargin(),
  });

  const profit = profitQuery.data?.data;
  const margin = profit?.margin ?? 0;

  // The margin reads as a share of the revenue.
  const marginPercent = Math.max(0, Math.min(100, margin));

  return (
    <Card className="@container/card flex h-full flex-col">
      <CardHeader>
        <CardTitle>Profit &amp; Margin</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Gross profit after the batch cost price
          </span>
          <span className="@[540px]/card:hidden">Gross profit</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-6">
        {profitQuery.isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : !profit || profit.revenue === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            No sales recorded yet
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-4xl font-semibold tabular-nums">
                Rs. {profit.profit.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <TrendingUp className="size-4 text-green-500" />
                {margin}% margin
              </span>
            </div>

            <Progress value={marginPercent} className="h-3" />

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted/50 px-4 py-4">
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-base font-medium tabular-nums">
                  Rs. {profit.revenue.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 px-4 py-4">
                <p className="text-xs text-muted-foreground">Cost</p>
                <p className="flex items-center gap-1 text-base font-medium tabular-nums">
                  <Wallet className="size-3 text-muted-foreground" />
                  Rs. {profit.cost.toLocaleString()}
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
import * as React from "react";

import { cn } from "@/lib/utils";

function Progress({
  className,
  value,
  indicatorClassName,
  ...props
}: React.ComponentProps<"div"> & {
  value?: number;
  indicatorClassName?: string;
}) {
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        className,
      )}
      {...props}
    >
      <div
        data-slot="progress-indicator"
        className={cn(
          "h-full bg-primary transition-[width] duration-300 ease-out",
          indicatorClassName,
        )}
        style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
      />
    </div>
  );
}

export { Progress };
