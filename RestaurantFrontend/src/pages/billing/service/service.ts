import axiosInstance from "@/lib/axios-request";
import type { T_BillData } from "../types/types";
import { UrlConstants } from "@/constants/endpoints";
import type {
  T_AxiosResponseWithoutPagination,
  T_AxiosResponseWithPagination,
} from "@/types/common";

export const getAllBills = async (args: {
  page?: number;
  limit?: number;
}) => {
  const response: T_AxiosResponseWithPagination<T_BillData> =
    await axiosInstance.get(`${UrlConstants.BILLING_URL}`, {
      params: {
        page: args.page,
        limit: args.limit,
      },
    });
  return response.data;
};

export const getBillById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_BillData> =
    await axiosInstance.get(`${UrlConstants.BILLING_URL}/${id}`);
  return response.data;
};

export const removeBill = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.BILLING_URL}/${id}`,
  );
  return response.data;
};
