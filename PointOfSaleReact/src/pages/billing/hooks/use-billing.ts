import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import type { AxiosError } from "axios";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { isEditableTarget, isInsideOverlay } from "@/lib/shortcuts";
import type { T_UseQueryError } from "@/types/common";
import type { T_BillData } from "@/components/dialog/bill-receipt-dialog";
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
import { billingItemSchema } from "../schema/schema";
import type {
  T_BillingItemSchema,
  T_BillingItemSchemaInput,
} from "../schema/schema";
import { createBilling } from "../service/service";
import type {
  T_BillingItem,
  T_ProductsWithBatches,
  T_ShowBillingItem,
} from "../types/types";
import {
  computeTotals,
  resolveBatch,
  resolveBestOfferForProduct,
  applyOfferToPrice,
  round2,
} from "../utils/billing-functions";
import { getAllOffers, type T_Offer } from "@/pages/offers/service/service";

const useLiveOffers = () => {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: [QUERY_KEYS.OFFER_LIST],
    queryFn: () => getAllOffers({ page: 1, limit: -1 }),
    staleTime: Infinity,
  });
  const live: T_Offer[] = (data?.data?.data ?? [])
    .filter((o) => o.active && o.isLive)
    .map((o) => ({ ...o, categoryId: o.categoryId ?? undefined }));
  return {
    live,
    invalidateOffers: () =>
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.OFFER_LIST] }),
  };
};

export type T_EditingItem = {
  productId: string;
  displayName: string;
  currentQuantity: number;
  visible: T_ShowBillingItem;
};

export const useBilling = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: categoryResult, isLoading: isCategoryFetchLoading } = useQuery({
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
  const liveOffers = useLiveOffers().live;

  const [billingItems, setBillingItems] = useState<T_BillingItem[]>([]);
  const [visibleBillingItems, setVisibleBillingItems] = useState<
    T_ShowBillingItem[]
  >([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<T_EditingItem | null>(null);
  const [openCartUpdateDialog, setOpenCartUpdateDialog] = useState(false);
  const [billReceiptOpen, setBillReceiptOpen] = useState(false);
  const [createdBill, setCreatedBill] = useState<T_BillData | null>(null);

  const form = useForm<T_BillingItemSchemaInput, unknown, T_BillingItemSchema>({
    resolver: zodResolver(billingItemSchema),
    defaultValues: { discountType: "Percentage", discount: 0 },
  });

  const discountType = useWatch({
    control: form.control,
    name: "discountType",
  });
  const discountValue =
    Number(useWatch({ control: form.control, name: "discount" })) || 0;
  const { subtotal, discountAmount, payable } = computeTotals(
    visibleBillingItems,
    discountType ?? "Percentage",
    discountValue,
  );
  const itemCount = visibleBillingItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const cartProductIds = useMemo(
    () => new Set(visibleBillingItems.map((i) => i.productId)),
    [visibleBillingItems],
  );

  const firstOfferedLine = visibleBillingItems.find(
    (i) => i.discountType && (i.discount ?? 0) > 0,
  );
  const hasOfferDiscount = !!firstOfferedLine;
  const summaryDiscountAmount = hasOfferDiscount
    ? round2(firstOfferedLine!.discount!)
    : discountAmount;
  const summaryDiscountType = hasOfferDiscount
    ? firstOfferedLine!.discountType!
    : discountType;
  const summaryDiscountValue = hasOfferDiscount
    ? firstOfferedLine!.discountValue!
    : discountValue;

  const removeProductFromBilling = (productId: string) => {
    setBillingItems((prev) =>
      prev.filter((item) => item.productId !== productId),
    );
    setVisibleBillingItems((prev) =>
      prev.filter((item) => item.productId !== productId),
    );
  };
  const increseProductToBilling = (productId: string) => {
    const item = visibleBillingItems.find((i) => i.productId === productId);
    if (!item) return;
    if (item.quantity >= item.stockQuantity) {
      toast.error(
        `Only ${item.stockQuantity} unit(s) of ${item.productName} are in stock.`,
      );
      return;
    }
    setBillingItems((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
        )
        .filter((i) => i.quantity > 0),
    );
    setVisibleBillingItems((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };
  const decreaseProductToBilling = (productId: string) => {
    setBillingItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
    setVisibleBillingItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };
  const buildVisibleItem = (
    product: T_ProductsWithBatches,
    batch: {
      batchId?: string;
      batchNumber?: string;
      price: number;
      stockQuantity: number;
    },
    quantity: number,
  ): T_ShowBillingItem => {
    const base = {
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
        total: Math.round(base.total - unitDiscount * quantity),
        discount: round2(unitDiscount * quantity),
        discountType: offer.discountType,
        discountValue: offer.discountValue,
        offerName: offer.name,
      };
    }
    return base;
  };

  const handleAddProductToBilling = (product: T_ProductsWithBatches) => {
    const { id, name } = product;
    const batch = resolveBatch(product);

    const existingItem = visibleBillingItems.find((i) => i.productId === id);
    if (existingItem) {
      if (existingItem.quantity >= existingItem.stockQuantity) {
        toast.error(
          `Stock limit reached — only ${existingItem.stockQuantity} unit(s) of ${name} are in stock.`,
        );
        return;
      }
      setBillingItems((prev) =>
        prev.map((i) =>
          i.productId === id ? { ...i, quantity: i.quantity + 1 } : i,
        ),
      );
      setVisibleBillingItems((prev) =>
        prev.map((i) =>
          i.productId === id ? { ...i, quantity: i.quantity + 1 } : i,
        ),
      );
      return;
    }
    const quantity = 1;
    setVisibleBillingItems((prev) => [
      ...prev,
      buildVisibleItem(product, batch, quantity),
    ]);
    setBillingItems((prev) => [
      ...prev,
      {
        productId: id,
        quantity,
        batchId: batch.batchId,
        batchNumber: batch.batchNumber,
      },
    ]);
  };

  const handleEditItem = (item: T_ShowBillingItem) => {
    setEditingItem({
      productId: item.productId,
      displayName: item.productName,
      currentQuantity: item.quantity,
      visible: item,
    });
    setOpenCartUpdateDialog(true);
  };
  const handleClearCart = () => {
    setBillingItems([]);
    setVisibleBillingItems([]);
    form.reset();
    setCartOpen(false);
  };

  const createBillingMutation = useMutation({
    mutationFn: createBilling,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.BILL_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.TOTAL_SALES] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.BEST_SELLERS] });
      setCreatedBill(res.data);
      setBillReceiptOpen(true);
      handleClearCart();
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      const errors = error.response?.data?.data as unknown as
        | Record<string, string[] | undefined>
        | undefined;
      if (errors && !Array.isArray(errors) && errors["billNumber"]) {
        toast.error(errors["billNumber"][0]);
        return;
      }
      if (errors && !Array.isArray(errors) && errors["quantity"]) {
        toast.error(errors["quantity"][0]);
        return;
      }
      if (errors && !Array.isArray(errors) && errors["products"]) {
        toast.error(errors["products"][0]);
        return;
      }

      mapFieldsOnError(error, form.setError);
      const msg = error.response?.data?.message || "";
      if (msg.includes("same unique value")) {
        toast.error("Bill already processing, please wait and try again.");
        return;
      }
      toast.error(msg || "Failed to create bill.");
    },
  });

  const handleCreateBill = form.handleSubmit((data) => {
    if (billingItems.length === 0) {
      toast.error("Please add at least one product to the billing list!");
      return;
    }
    const discount = Number(data.discount) || 0;
    if (data.discountType === "Exact" && discount > subtotal) {
      toast.error("Discount cannot be greater than the bill total");
      return;
    }
    const firstOfferedLine = visibleBillingItems.find((i) =>
      i.discountType && i.discount ? i.discount > 0 : undefined,
    );
    if (firstOfferedLine) {
      createBillingMutation.mutate({
        discountType: firstOfferedLine.discountType!,
        discount: round2(firstOfferedLine.discount ?? 0),
        products: billingItems,
      });
      return;
    }
    createBillingMutation.mutate({
      discountType: data.discountType ?? "Percentage",
      discount: discount,
      products: billingItems,
    });
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const hasMod = event.ctrlKey || event.metaKey;
      const blockedByDialog = openCartUpdateDialog || billReceiptOpen;
      if (hasMod && !event.altKey && event.key === "Enter") {
        if (
          !cartOpen ||
          blockedByDialog ||
          billingItems.length === 0 ||
          createBillingMutation.isPending
        )
          return;
        event.preventDefault();
        void handleCreateBill();
        return;
      }
      if (event.altKey && !hasMod && !event.shiftKey && event.code === "KeyC") {
        if (blockedByDialog) return;
        event.preventDefault();
        setCartOpen(!cartOpen);
        return;
      }
      if (hasMod || event.altKey || event.shiftKey) return;
      if (cartOpen || blockedByDialog) return;
      if (isEditableTarget(event.target) || isInsideOverlay(event.target))
        return;
      if (event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (isSearching) return;
        event.preventDefault();
        goToCategory(event.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return {
    search,
    setSearch,
    searchInputRef,
    debouncedSearch,
    isSearching,
    categories,
    currentSelectedCategory,
    setSelectedCategoryId,
    products,
    isProductsLoading,
    isProductsError,
    isCategoryFetchLoading,
    visibleBillingItems,
    cartProductIds,
    setVisibleBillingItems,
    setBillingItems,
    itemCount,
    subtotal,
    discountAmount: summaryDiscountAmount,
    payable,
    discountType: summaryDiscountType,
    discountValue: summaryDiscountValue,
    cartOpen,
    setCartOpen,
    editingItem,
    openCartUpdateDialog,
    setOpenCartUpdateDialog,
    form,
    createBillingMutation,
    handleCreateBill,
    handleClearCart,
    handleAddProductToBilling,
    handleEditItem,
    increseProductToBilling,
    decreaseProductToBilling,
    removeProductFromBilling,
    liveOffers,
    billReceiptOpen,
    setBillReceiptOpen,
    createdBill,
  };
};
export type T_BillingContext = ReturnType<typeof useBilling>;
