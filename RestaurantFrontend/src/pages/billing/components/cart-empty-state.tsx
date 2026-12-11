import { ShoppingCart } from "lucide-react";

/** Shown in place of the cart rows when nothing has been picked yet. */
const CartEmptyState = () => (
  <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-md border border-dashed p-6 text-center">
    <ShoppingCart className="size-8 text-muted-foreground/50" />
    <p className="text-sm font-medium">Your cart is empty</p>
    <p className="text-xs text-muted-foreground">
      Pick a product to start a new bill.
    </p>
  </div>
);

export default CartEmptyState;
