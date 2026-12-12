# Active and inactive flags

## Three levels: category, item, batch

Each level has its own `active` flag. "Sellable" means the row AND every ancestor above it are active: a batch sells only if the batch, its item and its category are all active.

## Deactivating never rewrites children

Turning a category off does not change its items, and turning a item off does not change its batches. The children simply stop being sellable while the parent is off and come back exactly as they were when it is switched on again. This is deliberate: "inactive" is a switch, not a deletion.

## Two different filters

- `active=true` on a list means "sellable only" — the row and all its ancestors active. This is what the billing screen uses.
- `status=active|inactive` on a management list filters on the row's OWN flag, so the Items page can show "inactive items" even if their category is also off.

## Where it shows up

- Billing: only sellable items and batches can be added to a cart.
- Dashboard stock alerts: only sellable items are counted.
- Item/batch/category lists: an "inactive" badge and a status filter.

## Deactivating vs deleting

Deactivating is reversible and keeps history (old bills still reference the item). Deleting is permanent. Sous can propose setting active to false as an edit with confirmation, but it has NO delete tool at all — deletion must be done in the app by a person.
