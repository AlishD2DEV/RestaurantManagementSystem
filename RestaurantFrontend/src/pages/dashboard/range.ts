import moment from "moment";

export type DateWindow = { from: string; to: string };
export type RangePreset = "today" | "7d" | "30d" | "month" | "custom";
export type DashboardRange = DateWindow & { preset: RangePreset };

export const ISO_DATE = "YYYY-MM-DD";

/**
 * Only /dashboard/revenue-trend can be narrowed today (the page slices its
 * response on the client). Flip this to true once the backend accepts
 * ?from=YYYY-MM-DD&to=YYYY-MM-DD on sales-by-category, sales-by-hour and
 * profit. Until then those cards are labelled "All time" so they never
 * pretend to follow the range picker.
 */
export const RANGE_PARAMS_ENABLED = true;

/** Header chip for cards the range does not narrow yet. */
export const RANGE_BADGE: string | undefined = RANGE_PARAMS_ENABLED
  ? undefined
  : "All time";

/** Query params to send, or undefined while the backend ignores them. */
export const rangeParams = (dates: DateWindow): DateWindow | undefined =>
  RANGE_PARAMS_ENABLED ? { from: dates.from, to: dates.to } : undefined;

/** Query-key suffix, so a card only refetches when the range matters to it. */
export const rangeKey = (dates: DateWindow): string[] =>
  RANGE_PARAMS_ENABLED ? [dates.from, dates.to] : [];

export function resolvePreset(
  preset: Exclude<RangePreset, "custom">,
): DashboardRange {
  const today = moment();
  const start = {
    today: today.clone(),
    "7d": today.clone().subtract(6, "days"),
    "30d": today.clone().subtract(29, "days"),
    month: today.clone().startOf("month"),
  }[preset];

  return { preset, from: start.format(ISO_DATE), to: today.format(ISO_DATE) };
}

/** Inclusive number of days between from and to. */
export const spanDays = (dates: DateWindow) =>
  moment(dates.to).diff(moment(dates.from), "days") + 1;

export function rangeLabel(range: DashboardRange): string {
  switch (range.preset) {
    case "today":
      return "Today";
    case "7d":
      return "Last 7 days";
    case "30d":
      return "Last 30 days";
    case "month":
      return "This month";
    case "custom":
      return `${moment(range.from).format("D MMM")} – ${moment(range.to).format("D MMM")}`;
  }
}
