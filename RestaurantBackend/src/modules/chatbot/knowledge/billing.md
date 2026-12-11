# Billing and receipts

## How a bill is made

The Billing page (Alt+6) is where a sale happens. The cashier searches or browses products, adds them to the cart, and creates the bill with Ctrl+Enter while the cart is open. Each cart line is a product with a quantity; decimals are allowed (for example 0.5 kg).

Creating a bill does three things in one transaction:

1. Picks the stock it draws from.
2. Decreases those batch quantities.
3. Saves the bill with a sequentially generated bill number (BILL-0001, BILL-0002, and so on — the number is shared across the whole app and is never reused).

If stock changes between reading and saving, the whole bill rolls back and the cashier is told which product is short. Nothing is half-saved.

## Which batch the sale comes from

A line that doesn't name a specific batch draws from the oldest batch that still has stock, batch by batch. If the first batch only has 3 units and the line needs 10, the first 3 come from it and the rest from the next batch. A line can also name a batch number directly (the cashier can pick it), and it falls back to the normal rule if that batch doesn't have enough.

If there isn't enough stock in total, the bill is refused with "Insufficient stock" — it never sells more than what is on the shelf.

## Prices and totals on the bill

- The unit price of a line is the batch's selling price after the discount rules (see Discounts and offers).
- Line total = unit price × quantity, rounded to 2 decimals.
- Bill total = the sum of the line totals.
- A discount can then be applied to the whole bill: "Exact" is a flat amount off, "Percentage" is a share of the total. The final amount can never go below zero.
- The bill stores both the total and the final amount, so the dashboard can report the real money taken.

## Editing and deleting bills

A bill can be edited or deleted in the Bills list (Alt+7). Editing or deleting a bill returns its stock to the batches it drew from. Bills are read-only for Chotu: it can show bills and totals, but it never changes or deletes them.

## Stock after a sale

Quantities live on batches, so after a bill the batch quantity is lower. When every batch of a product is sold out, the product shows as out of stock, and its listed price falls back to the newest batch (the price the next restock would carry).

## Receipts

The receipt window shows the bill number, the lines with their quantities and prices, the discount and the final amount. Esc closes it.
