import { UrlConstants } from "@/constants/endpoints";
import axiosInstance from "@/lib/axios-request";
import type {
  T_AxiosResponseWithoutPagination,
  T_AxiosResponseWithPagination,
} from "@/types/common";
import type { T_CategorySchema } from "../schema/schema";

export type T_Categories = {
  id: string;
  name: string;
  shortName: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};
export const getAllCategories = async (args: {
  page?: number;
  search?: string;
  limit?: number;
  /** true = only active categories (billing). Omit to get everything. */
  active?: boolean;
  /** true = active only, false = inactive only, undefined = all. */
  status?: boolean;
}) => {
  const response: T_AxiosResponseWithPagination<T_Categories> =
    await axiosInstance.get(`${UrlConstants.CATEGORY_URL}`, {
      params: {
        page: args.page,
        limit: args.limit,
        search: args.search || "",
        active: args.active,
        status:
          args.status === undefined
            ? undefined
            : args.status
              ? "active"
              : "inactive",
      },
    });
  return response.data;
};

export const removeCategory = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.CATEGORY_URL}/${id}`,
  );
  return response.data;
};

export const setCategoryStatus = async (args: {
  id: string;
  active: boolean;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Categories> =
    await axiosInstance.patch(
      `${UrlConstants.CATEGORY_URL}/${args.id}/status`,
      { active: args.active },
    );
  return response.data;
};

export const createCategory = async (data: T_CategorySchema) => {
  const response: T_AxiosResponseWithoutPagination<T_Categories> =
    await axiosInstance.post(`${UrlConstants.CATEGORY_URL}`, {
      name: data.name,
      shortName: data.shortName,
      active: data.active,
    });
  return response.data;
};

export const getProductsByCategoryId = async (id: string) => {
  const response: T_AxiosResponseWithPagination<T_Categories> =
    await axiosInstance.get(
      `${UrlConstants.PRODUCT_URL}${UrlConstants.CATEGORY_URL}/${id}`,
    );
  return response.data;
};

export const getCategoryById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_Categories> =
    await axiosInstance.get(`${UrlConstants.CATEGORY_URL}/${id}`);
  return response.data;
};

export const updateCategory = async (args: {
  data: T_CategorySchema;
  id: string;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Categories> =
    await axiosInstance.patch(`${UrlConstants.CATEGORY_URL}/${args.id}`, {
      name: args.data.name,
      shortName: args.data.shortName,
      active: args.data.active,
    });
  return response.data;
};
