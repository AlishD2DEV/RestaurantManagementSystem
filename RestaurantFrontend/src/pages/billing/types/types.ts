export type T_DiscountType = "Percentage" | "Exact";

/**
 * A product as the order / billing picker sees it.
 *
 * Price and stock live directly on the product row.
 */
export type T_CategoryRef = { id?: string; name: string };
export type T_PickerProduct = {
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
};

export type T_BillingItem = {
  productId: string;
  quantity: number;
};

export type T_ShowBillingItem = {
  productId: string;
  productName: string;
  categoryName: string;
  /** Item image path, shown as a thumbnail in the cart. */
  imageUrl?: string | null;
  /** lucide icon slug, used when there's no image. */
  icon?: string | null;
  price: number;
  quantity: number;
  total?: number;
  stockQuantity: number;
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

export type T_BillItem = {
  id: string;
  billId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  product: T_BillProduct;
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
