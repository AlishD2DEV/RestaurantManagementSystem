import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Info, Loader2, Snowflake } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getSeasonalProducts } from "@/pages/dashboard/service/service";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Products whose sales are concentrated in a few months.
 *
 * A product is seasonal when at least 60% of its units are sold in a
 * single month — that is the month to stock up before it starts.
 */
export function SeasonalProductsCard() {
  const seasonalQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SEASONAL_PRODUCTS],
    queryFn: () => getSeasonalProducts(),
  });

  const products = seasonalQuery.data?.data ?? [];
  const seasonal = products.filter((product) => product.isSeasonal);

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Seasonal Products</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Products that sell mostly in one month
          </span>
          <span className="@[540px]/card:hidden">Peaking products</span>
        </CardDescription>
        <CardAction>
          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <Badge variant="outline" className="cursor-pointer">
                    <Info className="size-3" />
                  </Badge>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent>
                <p>View all seasonal products</p>
              </TooltipContent>
            </Tooltip>

            <PopoverContent
              className="w-80 p-0 [scrollbar-width:thin]"
              align="end"
            >
              <div className="flex items-center justify-between border-b px-4 py-3">
                <p className="text-sm font-semibold">All Products</p>
                <Badge variant="secondary" className="text-xs">
                  {products.length} total
                </Badge>
              </div>

              <div className="max-h-72 divide-y overflow-y-auto">
                {seasonalQuery.isLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                  </div>
                ) : products.length ? (
                  products.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 px-4 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Peaks in {MONTHS[product.peakMonth]} ·{" "}
                          {product.totalUnitsSold} units
                        </p>
                      </div>
                      {product.isSeasonal ? (
                        <Badge
                          variant="secondary"
                          className="shrink-0 gap-1 text-xs"
                        >
                          <Snowflake className="size-3" />
                          {product.peakShare}%
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="shrink-0 text-xs"
                        >
                          Even
                        </Badge>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No sales data yet
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-3">
        {seasonalQuery.isLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          </div>
        ) : seasonal.length === 0 ? (
          <div className="flex h-24 flex-col items-center justify-center gap-1 text-sm text-muted-foreground">
            <CalendarDays className="size-5" />
            <span>No seasonal patterns yet</span>
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums">
                {seasonal.length}
              </span>
              <span className="text-sm text-muted-foreground">
                seasonal product{seasonal.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-2">
              {seasonal.slice(0, 4).map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Stock up before {MONTHS[product.peakMonth]}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-xs">
                    {MONTHS[product.peakMonth]}
                  </Badge>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
