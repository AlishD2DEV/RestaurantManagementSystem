import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DrawerLeft,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Form } from "@/components/form";
import { ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "../hooks/use-billing";
import BillingDialogs from "../components/billing-dialogs";
import CartItemsCards from "../components/cart-items-cards";
import CartSummary from "../components/cart-summary";
import ProductPicker from "../components/product-picker";
import { PAGE_HEIGHT_CLASS } from "./layout-constants";

/**
 * Phone layout.
 */
export default function PhoneBilling() {
  const billing = useBilling();

  return (
    <div className={cn("flex min-h-0 flex-col p-3", PAGE_HEIGHT_CLASS)}>
      <ProductPicker
        categories={billing.categories}
        search={billing.search}
        onSearchChange={billing.setSearch}
        searchInputRef={billing.searchInputRef}
        isSearching={billing.isSearching}
        selectedCategoryId={billing.currentSelectedCategory}
        onSelectCategory={billing.setSelectedCategoryId}
        products={billing.products}
        isProductsLoading={billing.isProductsLoading}
        isProductsError={billing.isProductsError}
        columnsClassName="grid grid-cols-2 gap-2"
        cartProductIds={billing.cartProductIds}
        onAdd={billing.handleAddProductToBilling}
      />

      {/* Running total and the way into the cart. */}
      <div className="flex shrink-0 items-center gap-3 rounded-lg border bg-background px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {billing.itemCount} item{billing.itemCount === 1 ? "" : "s"}
          </p>
          <p className="text-base font-bold tabular-nums text-foreground">
            Rs. {billing.payable.toLocaleString()}
          </p>
        </div>
        <Button
          type="button"
          className="shrink-0"
          onClick={() => billing.setCartOpen(true)}
        >
          <ShoppingCart className="size-4" />
          View Cart
          <Badge variant="secondary" className="tabular-nums">
            {billing.itemCount}
          </Badge>
        </Button>
      </div>

      <DrawerLeft open={billing.cartOpen} onOpenChange={billing.setCartOpen}>
        <DrawerHeader>
          <DrawerTitle>Current Bill</DrawerTitle>
          <DrawerDescription>
            {billing.itemCount} item{billing.itemCount === 1 ? "" : "s"} · Rs.{" "}
            {billing.payable.toLocaleString()}
          </DrawerDescription>
        </DrawerHeader>
        <Form {...billing.form}>
          <form
            className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4"
            onSubmit={billing.handleCreateBill}
          >
            <div className="min-h-0 flex-1 overflow-hidden">
              <CartItemsCards
                items={billing.visibleBillingItems}
                onDecrease={billing.decreaseProductToBilling}
                onIncrease={billing.increseProductToBilling}
                onRemove={billing.removeProductFromBilling}
                onEdit={billing.handleEditItem}
              />
            </div>
            <CartSummary
              form={billing.form}
              subtotal={billing.subtotal}
              discountAmount={billing.discountAmount}
              payable={billing.payable}
              discountType={billing.discountType}
              discountValue={billing.discountValue}
              onClear={billing.handleClearCart}
              isPending={billing.createBillingMutation.isPending}
            />
          </form>
        </Form>
      </DrawerLeft>

      <BillingDialogs billing={billing} />
    </div>
  );
}
