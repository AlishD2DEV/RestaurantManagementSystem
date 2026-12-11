export type T_DiscountType = "Percentage" | "Exact";

/**
 * A product as the billing screen sees it.
 *
 * Price and stock live on the batches, not on the product: the backend
 * aggregates the batches into `price`/`quantity` and the billing screen
 * picks the batch it sells from.
 */
export type T_CategoryRef = { id?: string; name: string };
export type T_ProductsWithBatches = {
  id: string;
  name: string;
  shortName: string;
  /** Relative image path, e.g. /uploads/products/<id>.webp */
  image?: string | null;
  /** lucide icon slug used when the product has no picture. */
  icon?: string | null;
  price: number;
  quantity: number;
  categoryId?: string;
  category?: T_CategoryRef;
  batches: {
    id: string;
    batchNumber: string;
    price: number;
    quantity: number;
  }[];
};

export type T_BillingItem = {
  productId: string;
  quantity: number;
  /**
   * Batch the units come from. Optional: when omitted the backend resolves
   * the batch itself, drawing from the oldest stock first.
   */
  batchId?: string;
  /**
   * Batch number generated on the frontend when the product was selected.
   * Sent so the server can prefer that batch; it falls back to resolving one
   * when the number does not match a batch of the product.
   */
  batchNumber?: string;
};

export type T_ShowBillingItem = {
  productId: string;
  productName: string;
  categoryName: string;
  /** Product image path, shown as a thumbnail in the cart. */
  imageUrl?: string | null;
  /** lucide icon slug, used when there's no image. */
  icon?: string | null;
  price: number;
  quantity: number;
  total?: number;
  stockQuantity: number;
  /** Batch the units are drawn from, once the product has been selected. */
  batchId?: string;
  /** Human readable batch label shown in the cart. */
  batchNumber?: string;
  /**
   * Discount that was applied to this line, either by an offer or manually.
   * Only populated when a live offer matched this product.
   */
  discount?: number;
  discountType?: T_DiscountType;
  discountValue?: number;
  /** Name of the offer that discounted this line, when applicable. */
  offerName?: string;
};

export type T_CreateBillingData = {
  discountType: T_DiscountType;
  discount: number;
  products: T_BillingItem[];
};

export type T_BillCategory = {
  id: string;
  name: string;
  shortName: string;
};

export type T_BillProduct = {
  id: string;
  name: string;
  shortName: string;
  category: T_BillCategory;
};

export type T_BillBatch = {
  id: string;
  batchNumber: string;
  // Batch prices are Decimal columns on the backend, so they arrive as strings.
  price: number | string;
  quantity: number;
};

export type T_BillItem = {
  id: string;
  billId: string;
  productId: string;
  batchId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  product: T_BillProduct;
  batch: T_BillBatch;
};

export type T_BillUser = {
  id: string;
  username: string;
  email: string;
};

export type T_BillData = {
  id: string;
  billNumber: number;
  userId: string;
  // These are Decimal columns on the backend, so they arrive as strings.
  total: number | string;
  discountType: T_DiscountType;
  discount: number | string;
  finalBillAmount: number | string;
  createdAt: string;
  updatedAt: string;
  billItems: T_BillItem[];
  user: T_BillUser;
};
