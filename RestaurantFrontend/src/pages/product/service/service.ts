import type {
  T_AxiosResponseWithoutPagination,
  T_AxiosResponseWithPagination,
} from "@/types/common";
import type { T_ProductSchema, T_ProductWithId } from "../schema/schema";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";
import type { T_Categories } from "@/pages/categories/service/service";

export type T_ProductBatch = {
  id: string;
  batchNumber: string;
  costPrice: number;
  price: number;
  quantity: number;
  productId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type T_Products = {
  id: string;
  name: string;
  shortName: string;
  image?: string | null;
  /** lucide icon slug used when the product has no picture. */
  icon?: string | null;
  active: boolean;
  // Price and stock live on the product's batches; the backend aggregates
  // them (active batches only) so the billing screen can read them directly.
  price: number;
  quantity: number;
  category: T_Categories;
  batches: T_ProductBatch[];
  createdAt: string;
  updatedAt: string;
};
export type T_ProductsByCategory = {
  id: string;
  name: string;
  shortName: string;
  image?: string | null;
  /** lucide icon slug used when the product has no picture. */
  icon?: string | null;
  active: boolean;
  price: number;
  quantity: number;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  category: T_Categories;
  batches: T_ProductBatch[];
};

export const getAllProducts = async (args: {
  page?: number;
  search?: string;
  limit?: number;
  /** true = only sellable products (product + category active). Omit for everything. */
  active?: boolean;
  /** true = active only, false = inactive only, undefined = all. */
  status?: boolean;
}) => {
  const response: T_AxiosResponseWithPagination<T_Products> =
    await axiosInstance.get(`${UrlConstants.PRODUCT_URL}`, {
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

// Sends the file as the raw request body; the backend returns its stored path.
export const uploadProductImage = async (file: File) => {
  const response: T_AxiosResponseWithoutPagination<{ image: string }> =
    await axiosInstance.post(`${UrlConstants.PRODUCT_URL}/image`, file, {
      headers: { "Content-Type": file.type },
    });
  return response.data;
};

// service/service.ts
export const createProduct = async (data: T_ProductSchema) => {
  const response: T_AxiosResponseWithoutPagination<T_ProductWithId> =
    await axiosInstance.post(`${UrlConstants.PRODUCT_URL}`, data);
  return response.data;
};

export const getProductById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_ProductSchema> =
    await axiosInstance.get(`${UrlConstants.PRODUCT_URL}/${id}`);
  return response.data;
};

export const updateProduct = async (args: {
  id: string;
  data: T_ProductSchema;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_ProductSchema> =
    await axiosInstance.patch(
      `${UrlConstants.PRODUCT_URL}/${args.id}`,
      args.data,
    );
  return response.data;
};

export const removeProduct = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.PRODUCT_URL}/${id}`,
  );
  return response.data;
};

export const setProductStatus = async (args: {
  id: string;
  active: boolean;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Products> =
    await axiosInstance.patch(`${UrlConstants.PRODUCT_URL}/${args.id}/status`, {
      active: args.active,
    });
  return response.data;
};

export const productsByCategory = async (id: string, active?: boolean) => {
  const response: T_AxiosResponseWithoutPagination<T_ProductsByCategory[]> =
    await axiosInstance.get(`${UrlConstants.PRODUCT_URL}/category/${id}`, {
      params: {
        page: 1,
        limit: 100,
        search: "",
        active,
      },
    });
  return response.data.data;
};
