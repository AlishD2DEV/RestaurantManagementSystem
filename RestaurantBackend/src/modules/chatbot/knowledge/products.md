# Items, batches and pricing

## A item has no price of its own

Price and stock live on a item's batches, not on the item. A item row only carries the name, short name, category, optional discount and the active flag. This is why a item can be sold at different prices over time: each restock is a new batch with its own cost price and selling price.

## What a batch is

A batch is one delivery of stock: a batch number (auto-generated if not given, like 261209-01), a cost price (what the restaurant paid), a selling price (what the customer pays) and a quantity. Quantities can have up to 2 decimal places. Adding stock means adding a batch; the app never rewrites an old batch's price.

## The selling price rule

The price a item sells at is the price of the OLDEST batch that still has stock — that's the batch the next sale draws from, so the screen and the bill always agree.

If every batch is sold out, the quoted price is the price of the NEWEST batch: the price the next restock would carry.

Everything that shows a price — the item list, stock alerts, best sellers — uses this same rule.

## Cost price and profit

Cost price only matters for profit: profit = selling price − cost price, per unit. The dashboard's profit figures come from each bill line's batch cost price × quantity, so they reflect what was actually sold.

## Short names

Every item has a short name of at most 5 characters, unique across the restaurant. It's the fast code a cashier types in the billing search. The app generates one when creating a item; Sous generates its own deterministic short names when bulk-creating (first letters of the words, then a numeric suffix if it clashes).

## Item images

An image is uploaded separately and stored as a path like /uploads/items/<id>.webp. Editing a item can change the image path; a item with no image shows a placeholder. Files are named once and never renamed.

## Creating items

A item needs a name (unique, at most 100 characters), a short name (unique, at most 5 characters) and a category that belongs to the same user. Optionally a first batch (cost price, price, quantity), a discount and the active flag. The name and short name uniqueness is checked by the server on every create and update.

## Editing items

Updates can change the name, short name, category, discount, image and active flag. Stock and prices are changed by editing or adding batches, not by editing the item. When the image changes, the old image file is removed.
