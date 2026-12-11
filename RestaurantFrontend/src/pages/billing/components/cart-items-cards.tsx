import { Button } from "@/components/ui/button";
import { EditIcon, Minus, Plus, Trash2 } from "lucide-react";
import type { T_ShowBillingItem } from "../types/types";
import CartEmptyState from "./cart-empty-state";
import ProductThumb from "./product-thumb";

/**
 * The cart as stacked cards. Used on phones, where a table would have to be
 * scrolled sideways. The list scrolls inside its parent.
 */
const CartItemsCards = ({
  items,
  onDecrease,
  onIncrease,
  onRemove,
  onEdit,
}: {
  items: T_ShowBillingItem[];
  onDecrease: (productId: string) => void;
  onIncrease: (productId: string) => void;
  onRemove: (productId: string) => void;
  onEdit: (item: T_ShowBillingItem) => void;
}) => {
  if (items.length === 0) return <CartEmptyState />;

  return (
    <ul className="no-scrollbar flex h-full flex-col gap-2 overflow-y-auto">
      {items.map((item) => (
        <li
          key={item.productId}
          className="flex gap-3 rounded-lg border bg-card p-2.5"
        >
          <ProductThumb
            src={item.imageUrl}
            icon={item.icon}
            alt={item.productName}
            className="size-16 rounded-md"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {item.productName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.categoryName}
                  {item.batchNumber && (
                    <span className="font-mono"> · {item.batchNumber}</span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label={`Edit ${item.productName} quantity`}
                  onClick={() => onEdit(item)}
                >
                  <EditIcon className="size-3" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 text-destructive hover:text-destructive"
                  aria-label={`Remove ${item.productName}`}
                  onClick={() => onRemove(item.productId)}
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
            {(item.offerName || item.discountType) && (
              <p className="text-xs text-primary">
                {item.offerName}
                {item.discountType && (
                  <span className="text-muted-foreground">
                    {" "}
                    (
                    {item.discountType === "Percentage"
                      ? `${item.discountValue}%`
                      : `Rs. ${item.discountValue}`}
                    )
                  </span>
                )}
              </p>
            )}
            <div className="mt-auto flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-7"
                  aria-label={`Decrease ${item.productName} quantity`}
                  onClick={() => onDecrease(item.productId)}
                >
                  <Minus className="size-3" />
                </Button>
                <span className="min-w-6 text-center text-sm tabular-nums">
                  {item.quantity}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-7"
                  aria-label={`Increase ${item.productName} quantity`}
                  onClick={() => onIncrease(item.productId)}
                >
                  <Plus className="size-3" />
                </Button>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">
                  Rs. {(item.quantity * item.price).toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  @ Rs. {item.price}
                </p>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default CartItemsCards;
