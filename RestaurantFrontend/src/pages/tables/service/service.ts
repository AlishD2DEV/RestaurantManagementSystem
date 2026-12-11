import type {
  T_AxiosResponseWithoutPagination,
} from "@/types/common";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";

export type T_TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED";

/** The active order attached to a table card (server sends a partial order). */
export type T_TableActiveOrder = {
  id: string;
  orderNumber: number;
  status: "OPEN" | "IN_PROGRESS" | "SERVED";
  total: number;
  orderedAt: string;
  startedAt?: string | null;
  servedAt?: string | null;
  waiter?: { id: string; username: string } | null;
  _count?: { items: number };
};

export type T_DiningTable = {
  id: string;
  number: number;
  capacity: number;
  status: T_TableStatus;
  createdAt: string;
  updatedAt: string;
  activeOrder: T_TableActiveOrder | null;
};

export type T_TableInput = {
  number: number;
  capacity?: number;
  status?: T_TableStatus;
};

export const getAllTables = async (args: { search?: string } = {}) => {
  const response: T_AxiosResponseWithoutPagination<T_DiningTable[]> =
    await axiosInstance.get(UrlConstants.TABLE_URL, {
      params: { search: args.search || "" },
    });
  return response.data;
};

export const getTableById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_DiningTable> =
    await axiosInstance.get(`${UrlConstants.TABLE_URL}/${id}`);
  return response.data;
};

export const createTable = async (data: T_TableInput) => {
  const response: T_AxiosResponseWithoutPagination<T_DiningTable> =
    await axiosInstance.post(UrlConstants.TABLE_URL, data);
  return response.data;
};

export const updateTable = async (args: { id: string; data: T_TableInput }) => {
  const response: T_AxiosResponseWithoutPagination<T_DiningTable> =
    await axiosInstance.patch(`${UrlConstants.TABLE_URL}/${args.id}`, args.data);
  return response.data;
};

export const removeTable = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.TABLE_URL}/${id}`,
  );
  return response.data;
};
