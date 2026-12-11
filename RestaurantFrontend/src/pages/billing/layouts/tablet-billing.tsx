import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "../hooks/use-billing";
import BillingDialogs from "../components/billing-dialogs";
import ProductPicker from "../components/product-picker";
import { PAGE_HEIGHT_CLASS } from "./layout-constants";
import CartDialog from "../components/cart-dialog";

/**
 * Tablet layout.
 */
export default function TabletBilling() {
  const billing = useBilling();

  return (
    <div className={cn("flex min-h-0 flex-col gap-3 p-3", PAGE_HEIGHT_CLASS)}>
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
        columnsClassName="grid grid-cols-3 md:grid-cols-4 gap-3"
        cartProductIds={billing.cartProductIds}
        onAdd={billing.handleAddProductToBilling}
        headerActions={
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between sm:w-auto"
            onClick={() => billing.setCartOpen(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="size-4" />
              Cart
            </span>
            <Badge variant="secondary" className="tabular-nums">
              {billing.itemCount}
            </Badge>
          </Button>
        }
      />

      <CartDialog billing={billing} />
      <BillingDialogs billing={billing} />
    </div>
  );
}
