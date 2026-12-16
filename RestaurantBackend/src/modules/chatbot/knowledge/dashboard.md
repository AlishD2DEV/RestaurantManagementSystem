# The dashboard

## Where the numbers come from

Everything on the dashboard is computed from the bills — the source of truth for what was actually sold — and is scoped to the signed-in restaurant. Revenue is the sum of the bills' final amounts (after discounts), not the sum of the pre-discount totals.

## Headline cards

- Today and yesterday: revenue and bill count for each calendar day, with the day-on-day comparison.
- This month: revenue and bills since the 1st of the month.
- All time: total revenue and total bills since the restaurant started.

## Revenue trend

A per-day series (default: the last 30 days) that can be grouped by day, week (weeks start on Monday) or month. When a date range is picked (from/to), that window wins. Dates are local calendar days, so there is no off-by-one across time zones.

## Profit and margin

For each bill line: revenue is the line total, cost is the item's cost price × quantity. Profit = revenue − cost, and margin = profit ÷ revenue × 100 (0 when there is no revenue).

## Sales by category

Each line's share of its bill is counted against that line's own category, so a bill with lines from two categories is split between them.

## Sales by hour

Bill count and revenue bucketed by hour of the day (0–23, local time) — the peak selling hours stand out.

## Seasonal items

An item is "seasonal" when its sales concentrate in a few months; the months it sells most in are its season. Useful for deciding what to stock before a festival season.

## Stock alerts

A sellable item (its own flag AND its category active) is flagged when its stock quantity is at or below 5 units. Out-of-stock items (0) are included — those are the strongest restock signal.

## Best sellers

Ranked by units sold (not revenue): the list answers "what moves off the shelf fastest", with revenue alongside. Ties are broken alphabetically.

## Tables and waiters

Table performance and waiter performance rank tables and waiters by revenue, bills, average bill value, orders, average service time and average turn time. The item daypart report splits item demand into morning, afternoon, evening and late-night.

## Currency

The app does not hardcode a currency symbol anywhere; amounts are plain numbers the restaurant's own formatting applies to. Never assume a currency when quoting figures.
