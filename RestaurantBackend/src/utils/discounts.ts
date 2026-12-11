import { prismaMain } from "@/lib/prismaClient";

/**
 * Discounts come from three places, and all of them are resolved with the
 * rules in this file so the screen and the bill always agree:
 *
 *   1. A product's own discount (`Product.discountType` / `Product.discount`).
 *   2. An offer that covers the product (`Offer`), applied automatically.
 *   3. A discount the cashier types on the whole bill (`Bill.discount`).
 *
 * The product's discount and the offer do not stack: the larger of the two
 * wins, which is what a shopper expects from "20% off" versus "Rs. 50 off".
 */

export const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * How much a discount takes off a line total.
 *
 * "Percentage" is a share of the line, "Exact" is a flat amount that can
 * never exceed the line itself.
 */
export const discountAmountFor = (
  lineTotal: number,
  discountType: string,
  discountValue: number,
): number => {
  if (!Number.isFinite(discountValue) || discountValue <= 0) return 0;
  if (discountType === "Percentage") {
    return round2(Math.min(lineTotal, (lineTotal * discountValue) / 100));
  }
  return round2(Math.min(lineTotal, discountValue));
};

export type T_OfferWithProducts = {
  id: string;
  name: string;
  discountType: string;
  discountValue: number;
  categoryId: string | null;
  products: { productId: string }[];
};

/** A product as the discount rules see it. */
export type T_DiscountableProduct = {
  id: string;
  categoryId: string;
  discountType?: string | null;
  discount?: number | null;
};

/**
 * Whether an offer covers a product: either the product is listed on the
 * offer, or the offer targets the product's category.
 */
export const offerCoversProduct = (
  offer: T_OfferWithProducts,
  product: T_DiscountableProduct,
): boolean => {
  if (offer.products.some((link) => link.productId === product.id)) return true;
  if (offer.categoryId && offer.categoryId === product.categoryId) return true;
  return false;
};

/**
 * The offers that are live right now for this user.
 *
 * An offer is live when it is active and today falls inside its optional
 * start and end dates.
 */
export const loadApplicableOffers = async (
  userId: string,
): Promise<T_OfferWithProducts[]> => {
  const now = new Date();

  return await prismaMain.offer.findMany({
    where: {
      userId,
      active: true,
      AND: [
        { OR: [{ startDate: null }, { startDate: { lte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gte: now } }] },
      ],
    },
    include: { products: { select: { productId: true } } },
    orderBy: { createdAt: "asc" },
  });
};

/**
 * The offer that gives the biggest discount on a single unit of a product.
 *
 * The comparison is per unit so the same offer wins on the product grid
 * and at the till, whatever the quantity turns out to be.
 */
export const resolveBestOffer = (
  product: T_DiscountableProduct,
  unitPrice: number,
  offers: T_OfferWithProducts[],
): T_OfferWithProducts | null => {
  let best: T_OfferWithProducts | null = null;
  let bestAmount = 0;

  for (const offer of offers) {
    if (!offerCoversProduct(offer, product)) continue;

    const amount = discountAmountFor(
      unitPrice,
      offer.discountType,
      offer.discountValue,
    );
    if (amount > bestAmount) {
      best = offer;
      bestAmount = amount;
    }
  }

  return best;
};

/**
 * The price a product actually sells at, once its own discount and the best
 * matching offer have been taken off.
 */
export const effectiveUnitPrice = (
  product: T_DiscountableProduct,
  unitPrice: number,
  offers: T_OfferWithProducts[],
): { unitPrice: number; discount: number; offerId: string | null } => {
  const productDiscount = discountAmountFor(
    unitPrice,
    product.discountType ?? "Percentage",
    product.discount ?? 0,
  );

  const offer = resolveBestOffer(product, unitPrice, offers);
  const offerDiscount = offer
    ? discountAmountFor(unitPrice, offer.discountType, offer.discountValue)
    : 0;

  // The larger of the two wins — they do not stack.
  const discount = Math.max(productDiscount, offerDiscount);

  return {
    unitPrice: round2(Math.max(0, unitPrice - discount)),
    discount: round2(discount),
    offerId: offer && offerDiscount >= productDiscount ? offer.id : null,
  };
};
