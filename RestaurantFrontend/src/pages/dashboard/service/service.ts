import type { T_AxiosResponseWithoutPagination } from "@/types/common";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";
import type { DateWindow } from "@/pages/dashboard/range";

export type T_DashboardSummary = {
  today: { revenue: number; bills: number };
  yesterday: { revenue: number; bills: number };
  thisMonth: { revenue: number; bills: number };
  /**
   * Optional until the backend sends it (see "Backend changes needed").
   * Same number of days as thisMonth, so the comparison is fair.
   */
  lastMonthToDate?: { revenue: number; bills: number };
  allTime: { revenue: number; bills: number; avgBillValue: number };
  changeVsYesterday: number | null;
};

export type T_TrendBucket = "day" | "week" | "month";

export type T_RevenuePoint = {
  date: string;
  revenue: number;
  bills: number;
};

export type T_CategorySales = {
  id: string;
  name: string;
  revenue: number;
  share: number;
};

export type T_Profit = {
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
};

export type T_HourlySales = {
  hour: number;
  bills: number;
  revenue: number;
};

export type T_SeasonalProduct = {
  id: string;
  name: string;
  shortName: string;
  totalUnitsSold: number;
  revenue: number;
  peakMonth: number;
  peakMonthUnits: number;
  peakShare: number;
  monthlyUnits: number[];
  isSeasonal: boolean;
};

export type T_StockAlert = {
  id: string;
  name: string;
  quantity: number;
  price: number;
};

export type T_BestSellerItem = {
  productId: string;
  product: { id: string; name: string; price: number };
  totalQuantitySold: number;
};

/** The headline numbers on the dashboard. */
export const getDashboardSummary = async () => {
  const response: T_AxiosResponseWithoutPagination<T_DashboardSummary> =
    await axiosInstance.get(UrlConstants.DASHBOARD_SUMMARY_URL);
  return response.data;
};

export const getRevenueTrend = async (
  range: T_TrendBucket,
  dates?: DateWindow,
) => {
  const response: T_AxiosResponseWithoutPagination<T_RevenuePoint[]> =
    await axiosInstance.get(UrlConstants.DASHBOARD_REVENUE_TREND_URL, {
      params: { range, ...dates },
    });
  return response.data;
};

export const getSalesByCategory = async (dates?: DateWindow) => {
  const response: T_AxiosResponseWithoutPagination<T_CategorySales[]> =
    await axiosInstance.get(UrlConstants.DASHBOARD_SALES_BY_CATEGORY_URL, {
      params: dates,
    });
  return response.data;
};

export const getProfitAndMargin = async (dates?: DateWindow) => {
  const response: T_AxiosResponseWithoutPagination<T_Profit> =
    await axiosInstance.get(UrlConstants.DASHBOARD_PROFIT_URL, {
      params: dates,
    });
  return response.data;
};

export const getSalesByHour = async (dates?: DateWindow) => {
  const response: T_AxiosResponseWithoutPagination<T_HourlySales[]> =
    await axiosInstance.get(UrlConstants.DASHBOARD_SALES_BY_HOUR_URL, {
      params: dates,
    });
  return response.data;
};

export const getSeasonalProducts = async () => {
  const response: T_AxiosResponseWithoutPagination<T_SeasonalProduct[]> =
    await axiosInstance.get(UrlConstants.DASHBOARD_SEASONAL_PRODUCTS_URL);
  return response.data;
};

export const getStockAlerts = async () => {
  const response: T_AxiosResponseWithoutPagination<T_StockAlert[]> =
    await axiosInstance.get(UrlConstants.DASHBOARD_STOCK_ALERTS_URL);
  return response.data;
};

export const getBestSellers = async (args: {
  page?: number;
  limit?: number;
}) => {
  const response: T_AxiosResponseWithoutPagination<{
    data: T_BestSellerItem[];
    pagination: { page: number; limit: number; total: number };
  }> = await axiosInstance.get(UrlConstants.DASHBOARD_BEST_SELLERS_URL, {
    params: {
      page: args.page ?? 1,
      limit: args.limit ?? 5,
    },
  });
  return response.data;
};


