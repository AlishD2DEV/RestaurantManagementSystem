# Items and pricing

## Price and stock live on the item

Each item has its own selling price (`price`), cost price (`costPrice`) and stock quantity (`quantity`). Quantities can have up to 2 decimal places.

## Selling price and cost price

- Selling price is what the customer pays, before item or offer discounts.
- Cost price only matters for profit: profit = selling price − cost price, per unit. The dashboard's profit figures come from each bill line's item cost price × quantity.
- Everything that shows a price — the item list, stock alerts, best sellers — uses the item's selling price.

## Short names

Every item has a short name of at most 5 characters, unique across the restaurant. It's the fast code a cashier types in the billing search. The app generates one when creating an item; Sous generates its own deterministic short names when bulk-creating (first letters of the words, then a numeric suffix if it clashes).

## Item images

An image is uploaded separately and stored as a path like /uploads/items/<id>.webp. Editing an item can change the image path; an item with no image shows a placeholder. Files are named once and never renamed.

## Creating items

An item needs a name (unique, at most 100 characters), a short name (unique, at most 5 characters), a category that belongs to the same user, a selling price, a cost price and a stock quantity (defaults to 0). Optionally a discount and the active flag. The name and short name uniqueness is checked by the server on every create and update.

## Editing items

Updates can change the name, short name, category, price, cost price, quantity, discount, image and active flag. When the image changes, the old image file is removed.
