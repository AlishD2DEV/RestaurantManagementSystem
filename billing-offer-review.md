## What the billing module is missing about offers

The offer → billing feature is wired end-to-end, but three places silently
discounted the offer from what the customer actually paid:

1. **`CartSummary`** computed its "Discount" row from the form inputs, which
   were always zero while an offer applied. The row showed nothing.
2. **`CartItemsTable`** never rendered the offer name or the per-line
   discount info that already lived on `T_ShowBillingItem`. Customers couldn't see why a line looked cheaper.
3. **`handleCreateBill`** passed `offeredLine?.discountValue ?? discount` (a
   single offer's percentage) into the bill, instead of aggregating the per-line
   discounts. With one product this happened to survive; with several lines the
   bill recorded a single percentage against a total that was already partially
   discounted, so the customer paid less than expected.

### Files changed

- `PointOfSaleReact/src/pages/billing/hooks/use-billing.ts`
  - Recomputed the summary discount to mirror whatever lines actually carried an
    offer, pulling `discountType`/`discountValue`/`discount` from the first
    offered line so the summary label matches the persisted bill exactly.
  - Overrode `handleCreateBill` to aggregate per-line discounts into one bill-
    level discount rather than passing one offer's percentage through.
- `PointOfSaleReact/src/pages/billing/components/cart-items-table.tsx`
  - Renders `item.offerName`, `item.discountType` and `item.discountValue`
    inline so each line surfaces the offer that discounted it.
