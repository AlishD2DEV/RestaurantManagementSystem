import { useQuery } from "@tanstack/react-query";



import { formatNumber } from "@/lib/format";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getSeasonalProducts } from "@/pages/dashboard/service/service";
import { ActionListCard, ListRows, TOP_N, type ListRowData } from "./action-list-card";
import { getCardStatus } from "./card-status";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * What should I stock up on?
 *
 * A product is seasonal when at least 60% of its units are sold in a
 * single month, which is the month to stock up before.
 */
export function SeasonalProductsCard({ className }: { className?: string }) {
  const seasonalQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SEASONAL_PRODUCTS],
    queryFn: () => getSeasonalProducts(),
  });

  const products = seasonalQuery.data?.data ?? [];
  const seasonal = products.filter((product) => product.isSeasonal);

  const rows: ListRowData[] = seasonal.map((product) => ({
    id: product.id,
    title: product.name,
    subtitle: `Stock up before ${MONTHS[product.peakMonth]}`,
    badge: `Peaks ${MONTHS[product.peakMonth]}`,
  }));

  // "View all" also lists the products with an even year-round pattern.
  const allRows: ListRowData[] = products.map((product) => ({
    id: product.id,
    title: product.name,
    subtitle: `${formatNumber(product.totalUnitsSold)} units sold`,
    badge: product.isSeasonal
      ? `${product.peakShare}% in ${MONTHS[product.peakMonth]}`
      : "Even",
  }));

  return (
    <ActionListCard
      title="Seasonal Products"
      question="What should I stock up on?"
      status={getCardStatus(seasonalQuery, seasonal.length === 0)}
      onRetry={() => void seasonalQuery.refetch()}
      rows={rows.slice(0, TOP_N)}
      total={products.length}
      summary={`${seasonal.length} seasonal product${seasonal.length === 1 ? "" : "s"}`}
      viewAllTitle="All products"
      viewAll={<ListRows rows={allRows} />}
      badge="Last 12 months"
      emptyTitle="No seasonal patterns yet"
      emptyDescription="Products that sell mostly in one month will show up here."
      className={className}
    />
  );
}
