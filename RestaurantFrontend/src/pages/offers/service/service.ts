import type {
  T_AxiosResponseWithPagination,
  T_AxiosResponseWithoutPagination,
} from "@/types/common";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";
import type { T_OfferSchema } from "../schema/schema";

export type T_Offer = {
  id: string;
  name: string;
  description?: string | null;
  discountType: "Exact" | "Percentage";
  discountValue: number;
  categoryId?: string | null;
  active: boolean;
  startDate?: string | null;
  endDate?: string | null;
  /** True when the offer is active and today falls inside its dates. */
  isLive: boolean;
  products: {
    id: string;
    productId: string;
    product: { id: string; name: string };
  }[];
};

export type T_OfferInput = T_OfferSchema;

export const getAllOffers = async (args: {
  page?: number;
  limit?: number;
  search?: string;
}) => {
  const response: T_AxiosResponseWithPagination<T_Offer> =
    await axiosInstance.get(UrlConstants.OFFER_URL, {
      params: {
        page: args.page,
        limit: args.limit,
        search: args.search || "",
      },
    });
  return response.data;
};

export const getOfferById = async (id: string) => {
  const response: T_AxiosResponseWithoutPagination<T_Offer> =
    await axiosInstance.get(`${UrlConstants.OFFER_URL}/${id}`);
  return response.data;
};

export const createOffer = async (data: T_OfferInput) => {
  const response: T_AxiosResponseWithoutPagination<T_Offer> =
    await axiosInstance.post(UrlConstants.OFFER_URL, data);
  return response.data;
};

export const updateOffer = async (args: { id: string; data: T_OfferInput }) => {
  const response: T_AxiosResponseWithoutPagination<T_Offer> =
    await axiosInstance.patch(`${UrlConstants.OFFER_URL}/${args.id}`, args.data);
  return response.data;
};

export const removeOffer = async (id: string) => {
  const response = await axiosInstance.delete(`${UrlConstants.OFFER_URL}/${id}`);
  return response.data;
};
