import { Form } from "@/components/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBilling } from "../hooks/use-billing";
import CartItemsTable from "./cart-items-table";
import CartSummary from "./cart-summary";

type CartDialogProps = {
  billing: ReturnType<typeof useBilling>;
};

/** The current bill in a centered dialog. Used by the tablet and laptop layouts. */
export default function CartDialog({ billing }: CartDialogProps) {
  const count = billing.itemCount;

  return (
    <Dialog open={billing.cartOpen} onOpenChange={billing.setCartOpen}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-3 p-0 sm:max-w-2xl">
        <DialogHeader className="px-4 pt-4 pr-12">
          <DialogTitle>Current Bill</DialogTitle>
          <DialogDescription>
            {count} item{count === 1 ? "" : "s"} · Rs.{" "}
            {billing.payable.toLocaleString()}
          </DialogDescription>
        </DialogHeader>

        <Form {...billing.form}>
          <form
            className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4"
            onSubmit={billing.handleCreateBill}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <CartItemsTable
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
      </DialogContent>
    </Dialog>
  );
}
