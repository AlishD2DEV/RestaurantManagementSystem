import { QueryClient } from "@tanstack/react-query";

export const QUERY_KEYS = {
  CURRENT_USER: "current-user",
  CATEGORY_LIST: "categories",
  CATEGORY: "category",
  PRODUCT_LIST: "products",
  PRODUCT: "product",
  BILL_LIST: "bills",
  TOTAL_SALES: "sales",
  BATCHES_LIST: "batches",
  BATCH: "batch",
  BEST_SELLERS: "bestsellers",
  LOW_STOCK: "lowstock",
  DASHBOARD_SUMMARY: "dashboard-summary",
  DASHBOARD_REVENUE_TREND: "dashboard-revenue-trend",
  DASHBOARD_SALES_BY_CATEGORY: "dashboard-sales-by-category",
  DASHBOARD_PROFIT: "dashboard-profit",
  DASHBOARD_SALES_BY_HOUR: "dashboard-sales-by-hour",
  DASHBOARD_SEASONAL_PRODUCTS: "dashboard-seasonal-products",
  DASHBOARD_SERVICE_METRICS: "dashboard-service-metrics",
  OFFER_LIST: "offers",
  OFFER: "offer",
  TABLE_LIST: "tables",
  TABLE: "table",
  ORDER_LIST: "orders",
  ORDER: "order",
  STAFF_LIST: "staff",
};

export const queryClient = new QueryClient();
