# Discounts and offers

## Three places a discount can come from

1. The product's own discount (set on the product: Exact or Percentage).
2. An offer that covers the product — applied automatically at the till.
3. A discount the cashier types on the whole bill.

All three are resolved by the same rules, so the product grid and the printed bill always show the same number.

## Exact vs Percentage

- "Percentage" is a share of the line: 20% off a 500 line takes off 100.
- "Exact" is a flat amount: 50 off takes off 50 — but never more than the line itself, so a line of 40 with a 50 discount becomes 0, not negative.

## Product discount and offer do not stack

For one product unit, the larger of the two wins. If a product has 10% off and a live offer gives 20% off, the customer gets 20% off. "20% off" versus "Rs. 50 off" — the bigger amount wins, per unit, so the same offer wins on the product grid and at the till whatever the quantity.

## What an offer is

An offer has a name, an optional description, a discount type (Exact or Percentage) and a value, plus optional start and end dates and an active flag. It can target specific products (by name/id) or a whole category.

An offer is LIVE when it is active AND today falls inside its optional start and end dates. Only live offers are applied at billing; the Offers list shows an "is live" badge.

## Applying an offer

An offer covers a product if the product is listed on the offer, or if the offer targets the product's category. When several offers apply, the one giving the biggest discount on a single unit wins.

## Bill-level discount

A discount on the whole bill is applied AFTER the line totals are summed: Exact takes that amount off the total, Percentage takes that share of it. The result is the final bill amount — the number the dashboard counts as revenue.

## Percentage limits

A percentage discount cannot exceed 100 (the server rejects it), and discount values must be greater than 0.
