import axiosInstance from "@/lib/axios-request";
import type { T_BillData, T_CreateBillingData } from "../types/types";
import { UrlConstants } from "@/constants/endpoints";
import type {
  T_AxiosResponseWithoutPagination,
  T_AxiosResponseWithPagination,
} from "@/types/common";

export const createBilling = async (data: T_CreateBillingData) => {
  // Check if discount is NaN, null, or undefined, and fall back to 0
  const safeDiscount = isNaN(data.discount) ? 0 : data.discount;

  const response: T_AxiosResponseWithoutPagination<T_BillData> =
    await axiosInstance.post(`${UrlConstants.BILLING_URL}`, {
      ...data,
      discount: safeDiscount, // Overwrites the discount with 0 if it was NaN
    });

  return response.data;
};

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
