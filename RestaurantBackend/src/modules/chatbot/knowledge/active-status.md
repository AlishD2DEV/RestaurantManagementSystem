# Active and inactive flags

## Two levels: category and item

Each level has its own `active` flag. "Sellable" means the row AND its ancestor are active: an item sells only if the item and its category are both active.

## Deactivating never rewrites children

Turning a category off does not change its items. The children simply stop being sellable while the parent is off and come back exactly as they were when it is switched on again. This is deliberate: "inactive" is a switch, not a deletion.

## Two different filters

- `active=true` on a list means "sellable only" — the row and its category active. This is what the order / take-order screens use.
- `status=active|inactive` on a management list filters on the row's OWN flag, so the Items page can show "inactive items" even if their category is also off.

## Where it shows up

- Take Order / Orders: only sellable items can be added to an order or bill.
- Dashboard stock alerts: only sellable items are counted.
- Item/category lists: an "inactive" badge and a status filter.

## Deactivating vs deleting

Deactivating is reversible and keeps history (old bills still reference the item). Deleting is permanent. Sous can propose setting active to false as an edit with confirmation, but it has NO delete tool at all — deletion must be done in the app by a person.
