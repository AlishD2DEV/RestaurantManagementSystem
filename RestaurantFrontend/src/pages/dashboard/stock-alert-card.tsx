import { useQuery } from "@tanstack/react-query";

import { formatRs } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getStockAlerts } from "@/pages/dashboard/service/service";
import {
  ActionListCard,
  ListRows,
  TOP_N,
  type ListRowData,
} from "./action-list-card";
import { getCardStatus } from "./card-status";

/** What needs restocking? Out-of-stock items come first. */
export function StockAlertCard({ className }: { className?: string }) {
  const stockQuery = useQuery({
    queryKey: [QUERY_KEYS.LOW_STOCK],
    queryFn: () => getStockAlerts(),
  });

  const items = [...(stockQuery.data?.data ?? [])].sort(
    (a, b) => a.quantity - b.quantity,
  );
  const outOfStock = items.filter((item) => item.quantity === 0).length;

  const rows: ListRowData[] = items.map((item) => ({
    id: item.id,
    title: item.name,
    subtitle: `${formatRs(item.price)} each`,
    badge: item.quantity === 0 ? "Out of stock" : `${item.quantity} left`,
    tone: item.quantity === 0 ? "bad" : "warn",
  }));

  return (
    <ActionListCard
      title="Stock Alert"
      question="What needs restocking?"
      status={getCardStatus(stockQuery, items.length === 0)}
      onRetry={() => void stockQuery.refetch()}
      rows={rows.slice(0, TOP_N)}
      total={rows.length}
      summary={
        outOfStock > 0
          ? `${outOfStock} out of stock`
          : `${rows.length} running low`
      }
      viewAllTitle="Low stock products"
      viewAll={<ListRows rows={rows} />}
      badge="Now"
      emptyTitle="All stocked up"
      emptyDescription="Nothing is running low."
      className={className}
    />
  );
}
