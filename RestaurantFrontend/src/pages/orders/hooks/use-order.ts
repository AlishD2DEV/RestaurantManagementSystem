import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { QUERY_KEYS } from "@/lib/query-keys";
import type { T_UseQueryError } from "@/types/common";
import {
  getAllCategories,
  type T_Categories,
} from "@/pages/categories/service/service";
import {
  getAllProducts,
  productsByCategory,
  type T_Products,
  type T_ProductsByCategory,
} from "@/pages/product/service/service";
import { getAllOffers, type T_Offer } from "@/pages/offers/service/service";
import type {
  T_BillingItem,
  T_ProductsWithBatches,
  T_ShowBillingItem,
} from "@/pages/billing/types/types";
import {
  applyOfferToPrice,
  resolveBatch,
  resolveBestOfferForProduct,
  round2,
} from "@/pages/billing/utils/billing-functions";
import { addOrderItems, createOrder } from "../service/service";

/**
 * The product picker + local cart behind the table order screen.
 *
 * Same product/category/offer queries and cart maths as the billing screen
 * (the POS UI is reused as-is); only the checkout differs: instead of
 * creating a Bill immediately, "Add to order" creates the order on the table
 * or appends to the order that is already open.
 */
export const useOrderCart = (args: { tableId: string; orderId?: string }) => {
  const { tableId, orderId } = args;
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: categoryResult } = useQuery({
    queryKey: [QUERY_KEYS.CATEGORY_LIST, "billing"],
    queryFn: () =>
      getAllCategories({ page: 1, search: "", limit: 100, active: true }),
  });
  const categories: T_Categories[] = categoryResult?.data?.data ?? [];
  const currentSelectedCategory = selectedCategoryId || categories[0]?.id || "";

  const goToCategory = (step: 1 | -1) => {
    if (categories.length === 0) return;
    const index = categories.findIndex((c) => c.id === currentSelectedCategory);
    const next =
      index < 0 ? 0 : (index + step + categories.length) % categories.length;
    setSelectedCategoryId(categories[next].id);
  };

  const getProductByCategoryQuery = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT_LIST, "billing", currentSelectedCategory],
    queryFn: () => productsByCategory(currentSelectedCategory, true),
    enabled: !!currentSelectedCategory,
  });
  const getProductBySearchQuery = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT_LIST, "billing-search", debouncedSearch],
    queryFn: () =>
      getAllProducts({
        search: debouncedSearch,
        page: 1,
        limit: 100,
        active: true,
      }),
    enabled: !!debouncedSearch,
  });

  const isSearching = !!debouncedSearch;
  const products: T_ProductsWithBatches[] = isSearching
    ? ((getProductBySearchQuery.data?.data?.data ?? []) as T_Products[])
    : ((getProductByCategoryQuery.data ?? []) as T_ProductsByCategory[]);
  const isProductsLoading = isSearching
    ? getProductBySearchQuery.isLoading
    : getProductByCategoryQuery.isLoading;
  const isProductsError = isSearching
    ? getProductBySearchQuery.isError
    : getProductByCategoryQuery.isError;

  const { data: offerResult } = useQuery({
    queryKey: [QUERY_KEYS.OFFER_LIST],
    queryFn: () => getAllOffers({ page: 1, limit: -1 }),
    staleTime: Infinity,
  });
  const liveOffers: T_Offer[] = (offerResult?.data?.data ?? [])
    .filter((o) => o.active && o.isLive)
    .map((o) => ({ ...o, categoryId: o.categoryId ?? undefined }));

  // ── Local cart ────────────────────────────────────────────────────────────
  const [cartItems, setCartItems] = useState<T_ShowBillingItem[]>([]);

  const cartProductIds = useMemo(
    () => new Set(cartItems.map((i) => i.productId)),
    [cartItems],
  );
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = round2(
    cartItems.reduce(
      (sum, item) => sum + (item.total ?? item.price * item.quantity),
      0,
    ),
  );

  const buildVisibleItem = (
    product: T_ProductsWithBatches,
    batch: { batchId?: string; batchNumber?: string; price: number; stockQuantity: number },
    quantity: number,
  ): T_ShowBillingItem => {
    const base: T_ShowBillingItem = {
      productId: product.id,
      productName: product.name,
      categoryName: product.category?.name ?? "—",
      imageUrl: product.image ?? null,
      icon: product.icon ?? null,
      price: batch.price,
      quantity,
      total: batch.price * quantity,
      stockQuantity: batch.stockQuantity,
      batchId: batch.batchId,
      batchNumber: batch.batchNumber,
    };
    const offer = resolveBestOfferForProduct(product, liveOffers);
    if (offer) {
      const unitDiscount = applyOfferToPrice(
        batch.price,
        offer.discountType,
        offer.discountValue,
      ).discount;
      return {
        ...base,
        total: Math.round((base.total ?? 0) - unitDiscount * quantity),
        discount: round2(unitDiscount * quantity),
        discountType: offer.discountType,
        discountValue: offer.discountValue,
        offerName: offer.name,
      };
    }
    return base;
  };

  const handleAddProduct = (product: T_ProductsWithBatches) => {
    const batch = resolveBatch(product);
    const existing = cartItems.find((i) => i.productId === product.id);
    if (existing) {
      if (existing.quantity >= existing.stockQuantity) {
        toast.error(
          `Stock limit reached — only ${existing.stockQuantity} unit(s) of ${product.name} are in stock.`,
        );
        return;
      }
      setCartItems((prev) =>
        prev.map((i) =>
          i.productId === product.id ? bumpQuantity(i, 1) : i,
        ),
      );
      return;
    }
    setCartItems((prev) => [...prev, buildVisibleItem(product, batch, 1)]);
  };

  /**
   * Re-quantity a line while keeping any offer discount: the stored `discount`
   * is the whole-line amount, so the per-unit price is derived from it.
   */
  const bumpQuantity = (item: T_ShowBillingItem, delta: number) => {
    const quantity = item.quantity + delta;
    const unit = item.discount
      ? round2(item.price - item.discount / item.quantity)
      : item.price;
    return { ...item, quantity, total: round2(unit * quantity) };
  };

  const increaseItem = (productId: string) =>
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? bumpQuantity(i, 1) : i)),
    );

  const decreaseItem = (productId: string) =>
    setCartItems((prev) =>
      prev
        .map((i) => (i.productId === productId ? bumpQuantity(i, -1) : i))
        .filter((i) => i.quantity > 0),
    );

  const removeItem = (productId: string) =>
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));

  const clearCart = () => setCartItems([]);

  // ── Checkout: create the order or append to the open one ──────────────────
  const toOrderLines = (): T_BillingItem[] =>
    cartItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      batchId: item.batchId,
      batchNumber: item.batchNumber,
    }));

  const addToOrderMutation = useMutation({
    mutationFn: (lines: T_BillingItem[]) =>
      orderId
        ? addOrderItems({ id: orderId, products: lines })
        : createOrder({ tableId, products: lines }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.ORDER] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.ORDER_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.TABLE_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT_LIST] });
      clearCart();
      toast.success(orderId ? "Items added to order." : "Order started.");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      const errors = error.response?.data?.data as unknown as
        | Record<string, string[] | undefined>
        | undefined;
      const first =
        errors && !Array.isArray(errors)
          ? Object.values(errors).find((v) => Array.isArray(v) && v[0])
          : undefined;
      toast.error(
        (Array.isArray(first) ? first[0] : undefined) ??
          error.response?.data?.message ??
          "Failed to add items.",
      );
    },
  });

  const handleAddToOrder = () => {
    if (cartItems.length === 0) {
      toast.error("Add at least one product first.");
      return;
    }
    addToOrderMutation.mutate(toOrderLines());
  };

  return {
    search,
    setSearch,
    searchInputRef,
    isSearching,
    categories,
    currentSelectedCategory,
    setSelectedCategoryId,
    goToCategory,
    products,
    isProductsLoading,
    isProductsError,
    cartItems,
    cartProductIds,
    itemCount,
    subtotal,
    handleAddProduct,
    increaseItem,
    decreaseItem,
    removeItem,
    clearCart,
    handleAddToOrder,
    isAddingToOrder: addToOrderMutation.isPending,
  };
};

export type T_OrderCartContext = ReturnType<typeof useOrderCart>;
