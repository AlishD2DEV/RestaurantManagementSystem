import { useQuery } from "@tanstack/react-query";
import { Loader2, TrendingUp, Wallet } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getProfitAndMargin } from "@/pages/dashboard/service/service";

/**
 * Gross profit and margin.
 *
 * The cost price lives on the batch a sale came from, so this is the real
 * margin — not the bill total minus a guessed cost.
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
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Profit &amp; Margin</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Gross profit after the batch cost price
          </span>
          <span className="@[540px]/card:hidden">Gross profit</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {profitQuery.isLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : !profit || profit.revenue === 0 ? (
          <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
            No sales recorded yet
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold tabular-nums">
                Rs. {profit.profit.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <TrendingUp className="size-4 text-green-500" />
                {margin}% margin
              </span>
            </div>

            <Progress value={marginPercent} className="h-2" />

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="font-medium tabular-nums">
                  Rs. {profit.revenue.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-xs text-muted-foreground">Cost</p>
                <p className="flex items-center gap-1 font-medium tabular-nums">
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
