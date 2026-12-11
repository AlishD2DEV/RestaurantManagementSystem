import { useQuery } from "@tanstack/react-query";
import {
  CalendarRange,
  Receipt,
  ReceiptIndianRupee,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";

import { TONE_TEXT, type Tone } from "@/components/dashboard/tone";
import { formatNumber, formatPercent, formatRs, pctChange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  RANGE_BADGE,
  rangeKey,
  rangeLabel,
  RANGE_PARAMS_ENABLED,
  rangeParams,
  type DashboardRange,
} from "@/pages/dashboard/range";
import {
  getDashboardSummary,
  getProfitAndMargin,
  getStockAlerts,
} from "@/pages/dashboard/service/service";
import { getCardStatus } from "./card-status";
import { KpiCard } from "./kpi-card";

/** Margin health. Placeholder thresholds: tune them for your kind of shop. */
const MARGIN_GOOD = 20;
const MARGIN_OK = 10;

const marginTone = (margin: number): Tone =>
  margin >= MARGIN_GOOD ? "good" : margin >= MARGIN_OK ? "warn" : "bad";

type SummaryCardsProps = {
  range: DashboardRange;
};

/**
 * Five headline numbers: today, this month, profit (follows the range
 * picker, so "Today" shows today's profit), bills today and stock alerts.
 */
export function SummaryCards({ range }: SummaryCardsProps) {
  const summaryQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SUMMARY],
    queryFn: () => getDashboardSummary(),
  });
  const profitQuery = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_PROFIT, ...rangeKey(range)],
    queryFn: () => getProfitAndMargin(rangeParams(range)),
    placeholderData: (previous) => previous,
  });
  const stockQuery = useQuery({
    queryKey: [QUERY_KEYS.LOW_STOCK],
    queryFn: () => getStockAlerts(),
  });

  const summary = summaryQuery.data?.data;
  const profit = profitQuery.data?.data;
  const stock = stockQuery.data?.data ?? [];

  const todayBills = summary?.today.bills ?? 0;
  const avgBillToday =
    summary && todayBills > 0
      ? Math.round(summary.today.revenue / todayBills)
      : null;

  const lastMonth = summary?.lastMonthToDate;

  const outOfStock = stock.filter((item) => item.quantity === 0).length;
  const stockTone: Tone =
    outOfStock > 0 ? "bad" : stock.length > 0 ? "warn" : "good";

  // Show profit whenever the API answered. A real Rs. 0 or a loss is still data.
  const profitNow = profit ?? null;
  const profitTone = profitNow ? marginTone(profitNow.margin) : "neutral";
  const changeVsYesterday = summary?.changeVsYesterday ?? null;

  // "Today" gets its own label so it is obvious which day the number is for.
  const isToday = range.preset === "today";
  const profitLabel = isToday ? "Today's profit" : "Profit";
  const profitCaption = RANGE_PARAMS_ENABLED
    ? isToday
      ? undefined // the label already says "Today"
      : rangeLabel(range)
    : RANGE_BADGE;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <KpiCard
        label="Today's revenue"
        icon={ReceiptIndianRupee}
        value={formatRs(summary?.today.revenue ?? 0)}
        status={getCardStatus(summaryQuery, false)}
        onRetry={() => void summaryQuery.refetch()}
        delta={{ percent: changeVsYesterday, label: "vs yesterday" }}
        hint={
          changeVsYesterday === null
            ? `Yesterday: ${formatRs(summary?.yesterday.revenue ?? 0)}`
            : undefined
        }
      />

      <KpiCard
        label="This month"
        icon={CalendarRange}
        value={formatRs(summary?.thisMonth.revenue ?? 0)}
        status={getCardStatus(summaryQuery, false)}
        onRetry={() => void summaryQuery.refetch()}
        delta={
          lastMonth
            ? {
                percent: pctChange(
                  summary?.thisMonth.revenue ?? 0,
                  lastMonth.revenue,
                ),
                label: "vs last month",
              }
            : undefined
        }
        hint={`${formatNumber(summary?.thisMonth.bills ?? 0)} bills this month`}
      />

      <KpiCard
        label={profitLabel}
        icon={TrendingUp}
        value={profitNow ? formatRs(profitNow.profit) : "—"}
        status={getCardStatus(profitQuery, false)}
        onRetry={() => void profitQuery.refetch()}
        caption={profitCaption}
        hint={
          profitNow ? (
            <>
              <span className={cn("font-medium", TONE_TEXT[profitTone])}>
                {formatPercent(profitNow.margin)} margin
              </span>{" "}
              · Cost {formatRs(profitNow.cost)}
            </>
          ) : (
            "No profit data yet"
          )
        }
      />

      <KpiCard
        label="Bills today"
        icon={Receipt}
        value={formatNumber(todayBills)}
        status={getCardStatus(summaryQuery, false)}
        onRetry={() => void summaryQuery.refetch()}
        delta={{
          percent: pctChange(todayBills, summary?.yesterday.bills ?? 0),
          label: "vs yesterday",
        }}
        hint={
          avgBillToday !== null
            ? `Avg bill ${formatRs(avgBillToday)}`
            : `Avg bill ${formatRs(summary?.allTime.avgBillValue ?? 0)} (all time)`
        }
      />

      <KpiCard
        label="Stock alerts"
        icon={TriangleAlert}
        value={formatNumber(stock.length)}
        status={getCardStatus(stockQuery, false)}
        onRetry={() => void stockQuery.refetch()}
        className="sm:col-span-2 lg:col-span-2 xl:col-span-1"
        hint={
          stock.length === 0 ? (
            <span className={TONE_TEXT.good}>All products stocked</span>
          ) : (
            <span className={cn("font-medium", TONE_TEXT[stockTone])}>
              {outOfStock} out of stock · {stock.length - outOfStock} running
              low
            </span>
          )
        }
      />
    </div>
  );
}
