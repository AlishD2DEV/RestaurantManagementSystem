import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EditIcon, Minus, Plus, Trash2 } from "lucide-react";
import type { T_ShowBillingItem } from "../types/types";
import CartEmptyState from "./cart-empty-state";
import ProductThumb from "./product-thumb";

/**
 * The cart as a table. Used on tablets and laptops, where there is room for
 * columns. Phones use the stacked card list instead.
 *
 * It scrolls inside itself: the list stops growing at 40% of the screen
 * height, and the header stays pinned while the rows move.
 */
const CartItemsTable = ({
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
    <div className="max-h-[40vh] min-h-32 overflow-auto rounded-md border no-scrollbar">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-muted">
          <TableRow className="hover:bg-muted">
            <TableHead className="w-8 text-center">SN</TableHead>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="w-28 text-center">Quantity</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="w-16" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => (
            <TableRow key={item.productId}>
              <TableCell className="text-center text-muted-foreground">
                {index + 1}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <ProductThumb
                    src={item.imageUrl}
                    icon={item.icon}
                    alt={item.productName}
                    className="size-10 rounded-md lg:size-12"
                  />
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium">{item.productName}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.categoryName}
                    </span>
                    {item.batchNumber && (
                      <span className="font-mono text-xs text-muted-foreground/80">
                        {item.batchNumber}
                      </span>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {item.price}
              </TableCell>
              <TableCell>
                {item.offerName && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    {item.offerName}
                  </span>
                )}
                {item.discountType && (
                  <span className="text-xs text-muted-foreground">
                    (
                    {item.discountType === "Percentage"
                      ? `${item.discountValue}%`
                      : `Rs. ${item.discountValue}`}
                    )
                  </span>
                )}
                <div className="flex items-center justify-center gap-1">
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
                  <span className="w-6 text-center text-sm tabular-nums">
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
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                Rs. {(item.quantity * item.price).toLocaleString()}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default CartItemsTable;
