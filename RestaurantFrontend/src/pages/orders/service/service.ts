import type {
  T_AxiosResponseWithPagination,
  T_AxiosResponseWithoutPagination,
} from "@/types/common";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";
import type { T_BillingItem, T_BillData, T_DiscountType } from "@/pages/billing/types/types";

export type T_OrderStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "SERVED"
  | "CLOSED"
  | "CANCELLED";

export type T_OrderStatusAction = "IN_PROGRESS" | "SERVED" | "CLOSED" | "CANCELLED";

export type T_OrderItem = {
  id: string;
  orderId: string;
  productId: string;
  batchId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  createdAt: string;
  product: {
    id: string;
    name: string;
    shortName: string;
    icon?: string | null;
    image?: string | null;
  };
  batch: { id: string; batchNumber: string };
};

export type T_Order = {
  id: string;
  orderNumber: number;
  tableId: string;
  status: T_OrderStatus;
  notes?: string | null;
  total: number;
  orderedAt: string;
  startedAt?: string | null;
  servedAt?: string | null;
  closedAt?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
  table: { id: string; number: number; capacity: number; status: string };
  waiter?: { id: string; username: string } | null;
  user: { id: string; username: string };
  items: T_OrderItem[];
  bill?: {
    id: string;
    billNumber: number;
    finalBillAmount: number;
    paidAt: string;
  } | null;
};

export type T_CreateOrderInput = {
  tableId: string;
  products: T_BillingItem[];
  waiterId?: string;
  notes?: string;
};

export const getAllOrders = async (args: {
  page?: number;
  limit?: number;
  status?: string;
  tableId?: string;
  active?: boolean;
}) => {
  const response: T_AxiosResponseWithPagination<T_Order> =
    await axiosInstance.get(UrlConstants.ORDER_URL, {
      params: {
        page: args.page,
        limit: args.limit,
        status: args.status || "",
        tableId: args.tableId || "",
        active: args.active ? "true" : "",
      },
    });
  return response.data;
};

export const getOrderById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_Order> =
    await axiosInstance.get(`${UrlConstants.ORDER_URL}/${id}`);
  return response.data;
};

/** The live order of a table: `{ table, order }` with order = null when free. */
export const getTableOrder = async (tableId: string) => {
  const response: T_AxiosResponseWithoutPagination<{
    table: { id: string; number: number };
    order: T_Order | null;
  }> = await axiosInstance.get(`${UrlConstants.ORDER_URL}/table/${tableId}`);
  return response.data;
};

export const createOrder = async (data: T_CreateOrderInput) => {
  const response: T_AxiosResponseWithoutPagination<T_Order> =
    await axiosInstance.post(UrlConstants.ORDER_URL, data);
  return response.data;
};

export const addOrderItems = async (args: {
  id: string;
  products: T_BillingItem[];
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Order> =
    await axiosInstance.post(`${UrlConstants.ORDER_URL}/${args.id}/items`, {
      products: args.products,
    });
  return response.data;
};

export const updateOrderStatus = async (args: {
  id: string;
  status: T_OrderStatusAction;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Order> =
    await axiosInstance.patch(`${UrlConstants.ORDER_URL}/${args.id}/status`, {
      status: args.status,
    });
  return response.data;
};

/** Settles the order and returns the created Bill (receipt-ready). */
export const payOrder = async (args: {
  id: string;
  discountType: T_DiscountType;
  discount: number;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_BillData> =
    await axiosInstance.post(`${UrlConstants.ORDER_URL}/${args.id}/pay`, {
    discountType: args.discountType,
    discount: args.discount,
  });
  return response.data;
};
