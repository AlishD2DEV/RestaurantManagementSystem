# Taking orders, billing and receipts

## How a bill is made

Waiters and admins take orders for a dining table from the Take Order page. Opening a table lets them search or browse items, add them to the cart, and save the order. Each line is an item with a quantity; decimals are allowed (for example 0.5 kg).

Stock is reserved when the order is created: order creation checks every line has enough stock and decreases the item's stock quantity in the same transaction.

## Paying a table (making the bill)

From Take Order, a table with an active order has a Bill Table button that opens the order with the Pay dialog. Paying the order creates the bill and closes the order. Creating a bill:

1. Uses the order's lines (or the selected lines).
2. Keeps stock already taken when the order was created; a direct bill decreases the item's stock quantity.
3. Saves the bill with a sequentially generated bill number (BILL-0001, BILL-0002, and so on — the number is shared across the whole app and is never reused).

If stock changes between reading and saving, the operation rolls back and the user is told which item is short. Nothing is half-saved.

## Stock

Stock quantity lives on the item itself. If there isn't enough stock, the order or bill is refused with "Insufficient stock" — it never sells more than what is on the shelf.

## Prices and totals on the bill

- The unit price of a line is the item's selling price after the discount rules (see Discounts and offers).
- Line total = unit price × quantity, rounded to 2 decimals.
- Bill total = the sum of the line totals.
- A discount can then be applied to the whole bill: "Exact" is a flat amount off, "Percentage" is a share of the total. The final amount can never go below zero.
- The bill stores both the total and the final amount, so the dashboard can report the real money taken.

## Editing and deleting bills

Bills are listed on the Bills page (Alt+5). Editing or deleting a bill returns its stock to the items it drew from. Bills are read-only for Sous: it can show bills and totals, but it never changes or deletes them.

## Stock after a sale

After a bill the item's quantity is lower. When an item reaches 0 it shows as out of stock.

## Receipts

The receipt window shows the bill number, the lines with their quantities and prices, the discount and the final amount. Esc closes it.
