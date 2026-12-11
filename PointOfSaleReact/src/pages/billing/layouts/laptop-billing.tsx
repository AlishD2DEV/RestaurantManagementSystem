import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "../hooks/use-billing";
import BillingDialogs from "../components/billing-dialogs";
import CartDialog from "../components/cart-dialog";
import ProductPicker from "../components/product-picker";
import { PAGE_HEIGHT_CLASS } from "./layout-constants";

/**
 * Laptop / desktop layout.
 */
export default function LaptopBilling() {
  const billing = useBilling();

  return (
    <div className={cn("flex min-h-0 flex-col gap-3 p-4", PAGE_HEIGHT_CLASS)}>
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
        columnsClassName="grid grid-cols-3 gap-3 xl:grid-cols-4 2xl:grid-cols-5"
        cartProductIds={billing.cartProductIds}
        onAdd={billing.handleAddProductToBilling}
        headerActions={
          <Button
            type="button"
            className="w-full justify-between gap-3 sm:w-auto"
            onClick={() => billing.setCartOpen(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="size-4" />
              Cart · Rs. {billing.payable.toLocaleString()}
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
