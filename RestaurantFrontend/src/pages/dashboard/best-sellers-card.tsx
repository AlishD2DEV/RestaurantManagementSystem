import { useQuery } from "@tanstack/react-query";


import { formatNumber, formatRs } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  getBestSellers,
  type T_BestSellerItem,
} from "@/pages/dashboard/service/service";
import { ActionListCard, ListRows, ListSkeleton, TOP_N, type ListRowData } from "./action-list-card";
import { getCardStatus } from "./card-status";

/** The most the "View all" popover loads. */
const VIEW_ALL_LIMIT = 50;

const toRows = (items: T_BestSellerItem[]): ListRowData[] =>
  items.map((item, index) => ({
    id: item.productId,
    title: item.product.name,
    subtitle: `${formatRs(item.product.price)} per unit`,
    badge: `${formatNumber(item.totalQuantitySold)} sold`,
    rank: index + 1,
  }));

/** Loads only when the popover opens, because PopoverContent mounts on open. */
function BestSellersAll() {
  const allQuery = useQuery({
    queryKey: [QUERY_KEYS.BEST_SELLERS, 1, VIEW_ALL_LIMIT],
    queryFn: () => getBestSellers({ page: 1, limit: VIEW_ALL_LIMIT }),
  });

  if (allQuery.isPending) return <ListSkeleton />;
  if (allQuery.isError) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Couldn&apos;t load the full list.
      </p>
    );
  }
  return <ListRows rows={toRows(allQuery.data.data.data)} />;
}

/** What sells the most? */
export function BestSellersCard({ className }: { className?: string }) {
  const topQuery = useQuery({
    queryKey: [QUERY_KEYS.BEST_SELLERS, 1, TOP_N],
    queryFn: () => getBestSellers({ page: 1, limit: TOP_N }),
  });

  const rows = toRows(topQuery.data?.data?.data ?? []);
  const total = topQuery.data?.data?.pagination?.total ?? rows.length;

  return (
    <ActionListCard
      title="Best Sellers"
      question="What sells the most?"
      status={getCardStatus(topQuery, rows.length === 0)}
      onRetry={() => void topQuery.refetch()}
      rows={rows}
      total={total}
      summary={`Top ${rows.length} by units sold`}
      viewAllTitle="Best selling products"
      viewAll={<BestSellersAll />}
      badge="All time"
      emptyTitle="No sales yet"
      emptyDescription="Your best selling products will appear here."
      className={className}
    />
  );
}
