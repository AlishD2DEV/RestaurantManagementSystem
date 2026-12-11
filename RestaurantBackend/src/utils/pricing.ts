/**
 * A product carries no price of its own: both price and stock live on its
 * batches, and a sale line is always scoped to one batch.
 *
 * The billing screen draws from the oldest batch that still has stock, so
 * that batch's price is the one that is quoted to the customer and charged
 * on the bill. Anything that shows a product price (the product list, the
 * stock alerts, the best sellers) has to use the same rule, otherwise the
 * price on screen disagrees with the price on the bill.
 */
export type T_PricedBatch = {
  price: number;
  quantity: number;
};

/**
 * The price a product sells at.
 *
 * @param batches the product's batches, oldest first.
 */
export const resolveSellingPrice = (batches: T_PricedBatch[]): number => {
  if (batches.length === 0) return 0;

  // Oldest batch that still has stock — the one a sale is drawn from.
  const sellable = batches.find((batch) => batch.quantity > 0);
  if (sellable) return sellable.price;

  // Everything is sold out. Quote the newest batch, which is the price the
  // next restock would carry.
  return batches[batches.length - 1].price;
};
