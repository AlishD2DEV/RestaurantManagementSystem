/**
 * Client-side helpers for the billing screen.
 *
 * `generateBatchNumber` mirrors the naming convention the Node backend uses
 * (`src/utils/batchNumber.ts` -> `dateStamp()` plus a per-product daily
 * counter), so a number generated here looks exactly like one the server
 * would have produced. The server still owns uniqueness: it rejects a
 * duplicate for the same product and its auto-number path retries on
 * collision.
 */

/** `YYYYMMDD` for the given date, matching the backend's `dateStamp`. */
export const dateStamp = (d: Date = new Date()): string =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;

/**
 * Build the batch number the next batch of a product would carry.
 *
 * @param existingBatches the product's batches, so the daily counter can be
 *   advanced past the ones already created today.
 */
export const generateBatchNumber = (
  existingBatches: { batchNumber: string }[] = [],
): string => {
  const today = dateStamp();
  const createdToday = existingBatches.filter((batch) =>
    batch.batchNumber?.startsWith(today),
  ).length;

  return `${today}-${String(createdToday + 1).padStart(2, "0")}`;
};

/** `BILL-0001` style label used by the receipt and the bills table. */
export const formatBillNumber = (n: number): string =>
  `BILL-${String(n).padStart(4, "0")}`;
