"use client";

import { QUERY_KEYS } from "@/lib/query-keys";
import {
  getBestSellers,
  getStockAlerts,
} from "@/pages/dashboard/service/service";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Badge } from "./ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import {
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  PackageCheck,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { Button } from "./ui/button";

const BEST_SELLER_LIMIT = 5;

/** Shared height cap so Row 4 never stretches the page. */
export const ROW4_CARD_MAX = "max-h-[640px] overflow-y-auto";

export function SectionCards() {
  const [bestSellerPage, setBestSellerPage] = useState(1);

  const bestSellersQuery = useQuery({
    queryKey: [QUERY_KEYS.BEST_SELLERS, bestSellerPage, BEST_SELLER_LIMIT],
    queryFn: () =>
      getBestSellers({ page: bestSellerPage, limit: BEST_SELLER_LIMIT }),
    placeholderData: (prev) => prev, // keeps the list stable while paging
  });

  const bestSellerTopQuery = useQuery({
    queryKey: [QUERY_KEYS.BEST_SELLERS, 1, 1],
    queryFn: () => getBestSellers({ page: 1, limit: 1 }),
  });

  const lowStockQuery = useQuery({
    queryKey: [QUERY_KEYS.LOW_STOCK],
    queryFn: () => getStockAlerts(),
  });

  const bestSellerTotal = bestSellersQuery.data?.data?.pagination?.total ?? 0;
  const bestSellerPages = Math.max(
    1,
    Math.ceil(bestSellerTotal / BEST_SELLER_LIMIT),
  );

  const topSeller = bestSellerTopQuery.data?.data?.data?.[0];
  const lowStockItems = lowStockQuery.data?.data ?? [];

  // Fragment le duita Card lai parent grid ko direct child banauncha,
  // so dashboard ko gap-3 duitai ko bich ma lagcha.
  return (
    <>
      {/* Best Selling Product */}
      <Card className={`@container/card ${ROW4_CARD_MAX}`}>
        <CardHeader>
          <CardDescription>Best Selling Product</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {bestSellerTopQuery.isLoading
              ? "..."
              : (topSeller?.product.name ?? "N/A")}
          </CardTitle>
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
                  <p>View all best sellers</p>
                </TooltipContent>
              </Tooltip>

              <PopoverContent className="w-72 p-0" align="end">
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <p className="text-sm font-semibold">Best Selling Products</p>
                  <Badge variant="secondary" className="text-xs">
                    {bestSellerTotal} total
                  </Badge>
                </div>

                <div className="max-h-64 divide-y overflow-y-auto [scrollbar-width:thin] [scrollbar-color:gray_transparent]">
                  {bestSellersQuery.isLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : bestSellersQuery.data?.data?.data?.length ? (
                    bestSellersQuery.data.data.data.map((item, index) => (
                      <div
                        key={item.productId}
                        className="flex items-center gap-3 px-4 py-2.5"
                      >
                        <span className="w-5 text-xs font-medium text-muted-foreground">
                          #
                          {(bestSellerPage - 1) * BEST_SELLER_LIMIT + index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Rs. {item.product.price}
                          </p>
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          {item.totalQuantitySold} sold
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      No data yet
                    </div>
                  )}
                </div>

                {bestSellerTotal > BEST_SELLER_LIMIT && (
                  <div className="flex items-center justify-between border-t px-4 py-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={bestSellerPage === 1}
                      onClick={() => setBestSellerPage((p) => p - 1)}
                    >
                      <ChevronLeft className="size-4" />
                      Prev
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {bestSellerPage} / {bestSellerPages}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={bestSellerPage >= bestSellerPages}
                      onClick={() => setBestSellerPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </CardAction>
        </CardHeader>
        <CardFooter className="mt-auto flex-col items-start gap-1 text-sm">
          <div className="flex gap-2 font-medium">
            {bestSellerTopQuery.isLoading ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : topSeller ? (
              <>
                <TrendingUp className="size-5" />
                {topSeller.totalQuantitySold} units sold
              </>
            ) : (
              <span className="text-muted-foreground">No sales yet</span>
            )}
          </div>
          <div className="text-muted-foreground">
            {topSeller
              ? `Rs. ${topSeller.product.price} per unit`
              : "Best selling product will appear here"}
          </div>
        </CardFooter>
      </Card>

      {/* Stock Alert */}
      <Card className={`@container/card ${ROW4_CARD_MAX}`}>
        <CardHeader>
          <CardDescription>Stock Alert</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {lowStockQuery.isLoading ? "..." : lowStockItems.length}
          </CardTitle>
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
                  <p>View low stock products</p>
                </TooltipContent>
              </Tooltip>

              <PopoverContent className="w-72 p-0" align="end">
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <p className="text-sm font-semibold">Low Stock Products</p>
                  <Badge variant="destructive" className="text-xs">
                    {lowStockItems.length} items
                  </Badge>
                </div>

                <div className="max-h-64 divide-y overflow-y-auto">
                  {lowStockQuery.isLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : lowStockItems.length ? (
                    lowStockItems.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center gap-3 px-4 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Rs. {item.price}
                          </p>
                        </div>
                        <Badge
                          variant={
                            item.quantity === 0 ? "destructive" : "outline"
                          }
                          className="shrink-0 text-xs"
                        >
                          {item.quantity === 0
                            ? "Out of stock"
                            : `${item.quantity} left`}
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      All products are well stocked
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </CardAction>
        </CardHeader>

        <CardFooter className="mt-auto flex-col items-start gap-1 text-sm">
          <div className="flex gap-2 font-medium">
            {lowStockQuery.isLoading ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : lowStockItems.length ? (
              <>
                <TriangleAlert className="size-4 text-destructive" />
                {lowStockItems.length} product
                {lowStockItems.length > 1 ? "s" : ""} need restocking
              </>
            ) : (
              <>
                <PackageCheck className="size-4 text-green-500" />
                All products stocked
              </>
            )}
          </div>
          <div className="text-muted-foreground">
            {lowStockItems.length
              ? `Including: ${lowStockItems[0].name}${
                  lowStockItems.length > 1
                    ? ` and ${lowStockItems.length - 1} more`
                    : ""
                }`
              : "Stock levels are healthy"}
          </div>
        </CardFooter>
      </Card>
    </>
  );
}
