/**
 * One number format for the whole app: Indian/Nepali digit grouping.
 * 125000 -> "1,25,000"
 */
const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** 125000 -> "1,25,000" */
export const formatNumber = (value: number) => grouped.format(value);

/** 125000 -> "Rs. 1,25,000" */
export const formatRs = (value: number) => `Rs. ${grouped.format(value)}`;

/** Chart axes only: 125000 -> "Rs. 1.3L" */
export const formatRsCompact = (value: number) =>
  `Rs. ${compact.format(value)}`;

/** 12.345 -> "12.3%" */
export const formatPercent = (value: number) =>
  `${Math.round(value * 10) / 10}%`;

/** Percent change from previous to current. null when there is no baseline. */
export const pctChange = (current: number, previous: number): number | null =>
  previous === 0
    ? null
    : Math.round(((current - previous) / previous) * 1000) / 10;
