import { UrlConstants } from "@/constants/endpoints";
import axiosInstance from "@/lib/axios-request";
import type { T_Products } from "@/pages/product/service/service";
import type {
  T_AxiosResponseWithoutPagination,
  T_AxiosResponseWithPagination,
} from "@/types/common";
import type { T_BatchCreateInput, T_BatchUpdateInput } from "../schema/schema";

export type T_Batches = {
  id: string;
  batchNumber: string;
  product: T_Products;
  costPrice: number;
  price: number;
  quantity: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};
export const getAllBatches = async (args: {
  page?: number;
  search?: string;
  limit?: number;
  /** true = active only, false = inactive only, undefined = all. */
  status?: boolean;
}) => {
  const response: T_AxiosResponseWithPagination<T_Batches> =
    await axiosInstance.get(`${UrlConstants.BATCH_URL}`, {
      params: {
        page: args.page,
        limit: args.limit,
        search: args.search || "",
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

export const removeBatch = async (id: string) => {
  const response = await axiosInstance.delete(
    `${UrlConstants.BATCH_URL}/${id}`,
  );
  return response.data;
};

export const setBatchStatus = async (args: { id: string; active: boolean }) => {
  const response: T_AxiosResponseWithoutPagination<T_Batches> =
    await axiosInstance.patch(`${UrlConstants.BATCH_URL}/${args.id}/status`, {
      active: args.active,
    });
  return response.data;
};

export const createBatch = async (data: T_BatchCreateInput) => {
  const response: T_AxiosResponseWithoutPagination<T_BatchCreateInput> =
    await axiosInstance.post(`${UrlConstants.BATCH_URL}`, {
      productId: data.productId,
      batchNumber: data.batchNumber,
      price: data.price,
      quantity: data.quantity,
      costPrice: data.costPrice,
    });
  return response.data;
};

export const getBatchById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_Batches> =
    await axiosInstance.get(`${UrlConstants.BATCH_URL}/${id}`);
  return response.data;
};

export const updateBatch = async (args: {
  id: string;
  data: T_BatchUpdateInput;
}) => {
  const response: T_AxiosResponseWithoutPagination<T_Batches> =
    await axiosInstance.patch(`${UrlConstants.BATCH_URL}/${args.id}`, {
      batchNumber: args.data.batchNumber,
      price: args.data.price,
      quantity: args.data.quantity,
      costPrice: args.data.costPrice,
    });
  return response.data;
};
