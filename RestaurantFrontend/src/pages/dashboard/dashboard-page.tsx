import * as React from "react";
import PageHeader from "@/components/common/page-header";
import { SalesByCategoryChart } from "@/components/dashboard/sales-by-category-chart";
import { SeasonalProductsCard } from "@/components/dashboard/seasonal-products-card";
import { resolvePreset, type DashboardRange } from "@/pages/dashboard/range";
import { BestSellersCard } from "./best-sellers-card";
import { DateRangeControl } from "./date-range-control";
import { RevenueTrendChart } from "./revenue-trend-chart";
import { SalesByHourChart } from "./sales-by-hour-chart";
import { ServiceMetricsCard } from "./service-metrics-card";
import { StockAlertCard } from "./stock-alert-card";
import { SummaryCards } from "./summary-cards";

export function DashboardPage() {
  const [range, setRange] = React.useState<DashboardRange>(() =>
    resolvePreset("30d"),
  );

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3 p-3 sm:p-4 lg:p-5 xl:p-6 overflow-y-auto">
      <PageHeader
        title="Dashboard"
        description="Sales, profit and stock at a glance."
        className="mb-0"
      />
      <DateRangeControl range={range} onChange={setRange} />

      <SummaryCards range={range} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <RevenueTrendChart range={range} className="min-w-0 lg:col-span-8" />
        <SalesByCategoryChart range={range} className="min-w-0 lg:col-span-4" />
        <SalesByHourChart range={range} className="min-w-0 lg:col-span-12" />
      </div>

      <ServiceMetricsCard />

      <h2 className="mt-1 text-sm font-medium text-muted-foreground">
        What to do next
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 pb-6">
        <StockAlertCard />
        <SeasonalProductsCard />
        <BestSellersCard className="md:col-span-2 xl:col-span-1" />
      </div>
    </div>
  );
}
