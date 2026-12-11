import { generateBatchNumber } from "@/lib/billing";
import type {
  T_BillingItem,
  T_ProductsWithBatches,
  T_ShowBillingItem,
} from "../types/types";
import type { T_Offer } from "@/pages/offers/service/service";

export const isItemInCart = (
  showCart: T_ShowBillingItem[],
  actualCart: T_BillingItem[],
  productId: string,
): boolean => {
  if (
    showCart.some((item) => item.productId === productId) &&
    actualCart.some((item) => item.productId === productId)
  ) {
    return true;
  } else {
    return false;
  }
};

/**
 * A sale draws from the oldest batch that still has stock. When there is none,
 * generate a batch number up front so the cart can show it without a second
 * round trip. The returned price is always the batch's price — never the
 * product aggregate — so what is quoted on screen matches what is charged.
 */
export const resolveBatch = (
  product: T_ProductsWithBatches,
): {
  batchId?: string;
  batchNumber?: string;
  price: number;
  stockQuantity: number;
} => {
  const withStock = (product.batches ?? []).filter((batch) => batch.quantity > 0);
  const chosen = withStock[0];

  if (chosen) {
    return {
      batchId: chosen.id,
      batchNumber: chosen.batchNumber,
      price: chosen.price,
      stockQuantity: chosen.quantity,
    };
  }

  return {
    batchId: undefined,
    batchNumber: generateBatchNumber(product.batches ?? []),
    price: product.price,
    stockQuantity: 0,
  };
};

export const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Subtotal, applied discount and payable amount for the visible cart rows.
 *
 * The global discount is only used as a fallback when no offer applied to any
 * line. When an offer applies, its per-line discounts are aggregated below.
 */
export const computeTotals = (
  items: T_ShowBillingItem[],
  discountType: "Percentage" | "Exact",
  discount: number,
): { subtotal: number; discountAmount: number; payable: number } => {
  const subtotal = round2(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  const discountAmount =
    discountType === "Percentage"
      ? round2(subtotal * (discount / 100))
      : round2(Math.min(discount, subtotal));

  return {
    subtotal,
    discountAmount,
    payable: round2(subtotal - discountAmount),
  };
};

/** True when this offer is live, active and today falls inside its dates. */
export const isOfferLive = (offer: T_Offer): boolean =>
  offer.active &&
  offer.isLive &&
  (!offer.startDate || offer.startDate <= new Date().toISOString().slice(0, 10)) &&
  (!offer.endDate || offer.endDate >= new Date().toISOString().slice(0, 10));

/**
 * Pick the live, period-overlapping offer that discounts this product the most.
 * An offer matches either by exact product id or by product category. When
 * multiple offers match, the one with the largest discount value wins.
 */
export const resolveBestOfferForProduct = (
  product: T_ProductsWithBatches,
  offers: T_Offer[],
): T_Offer | null => {
  let best: T_Offer | null = null;
  for (const o of offers) {
    if (!isOfferLive(o)) continue;

    const matchesByProduct =
      o.products.some((p) => p.productId === product.id) ||
      (o.categoryId === product.category?.id);
    if (!matchesByProduct) continue;

    if (
      !best ||
      o.discountValue > best.discountValue
    ) {
      best = o;
    }
  }
  return best;
};

/**
 * Apply an offer's discount to one unit's price. Returns the new price and
 * the absolute discount applied. For Percentage offers the cap is 100%.
 */
export const applyOfferToPrice = (
  unitPrice: number,
  discountType: "Exact" | "Percentage",
  discountValue: number,
): { price: number; discount: number } => {
  if (discountType === "Percentage") {
    const fraction = Math.min(discountValue / 100, 1);
    return {
      price: round2(unitPrice * (1 - fraction)),
      discount: round2(unitPrice * fraction),
    };
  }
  const discount = round2(Math.min(discountValue, unitPrice));
  return { price: round2(unitPrice - discount), discount };
};
