import type {
  T_AxiosResponseWithoutPagination,
} from "@/types/common";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";

export type T_StaffMember = {
  id: string;
  username: string;
  email: string;
  role: "WAITER";
  createdAt: string;
  _count?: { waiterOrders: number };
};

export type T_StaffInput = {
  username: string;
  email: string;
  password: string;
};

export const getAllStaff = async () => {
  const response: T_AxiosResponseWithoutPagination<T_StaffMember[]> =
    await axiosInstance.get(UrlConstants.STAFF_URL);
  return response.data;
};

export const createStaff = async (data: T_StaffInput) => {
  const response: T_AxiosResponseWithoutPagination<T_StaffMember> =
    await axiosInstance.post(UrlConstants.STAFF_URL, data);
  return response.data;
};

export const removeStaff = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.STAFF_URL}/${id}`,
  );
  return response.data;
};
