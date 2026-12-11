import { Card, CardContent } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { T_ProductsWithBatches } from "../types/types";
import ProductThumb from "./product-thumb";

type ProductCardProps = {
  product: T_ProductsWithBatches;
  inCart?: boolean;
  onAdd: (product: T_ProductsWithBatches) => void;
};

/**
 * One product in the picker grid. The whole card is the tap target, so the
 * grid stays usable on a phone with a thumb.
 * Aggregated stock view only - no per-batch separate cards.
 */
const ProductCard = ({ product, inCart = false, onAdd }: ProductCardProps) => {
  const price = product.price;
  const stockQty = product.quantity;

  const outOfStock = stockQty <= 0;
  const lowStock = !outOfStock && stockQty <= 5;

  return (
    <Card
      role="button"
      tabIndex={outOfStock ? -1 : 0}
      aria-disabled={outOfStock}
      aria-label={`Add ${product.name} to bill`}
      onClick={() => {
        if (outOfStock) {
          toast.error("This item is currently out of stock");
          return;
        }
        onAdd(product);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!outOfStock) onAdd(product);
        }
      }}
      className={cn(
        "group relative cursor-pointer transition-all duration-150",
        "hover:border-primary/40 hover:bg-muted/60 hover:shadow-md",
        "focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
        inCart &&
          "border-green-500 ring-2 ring-green-500/60 hover:border-green-500 dark:border-green-400 dark:ring-green-400/60 dark:hover:border-green-400",
        outOfStock && "cursor-not-allowed opacity-60 hover:shadow-none",
      )}
    >
      <CardContent className="flex h-full flex-col gap-2 p-3">
        {/* Same 4:3 box on every card, so the picture scales with the column width. */}
        <div className="relative">
          <ProductThumb
            src={product.image}
            icon={product.icon}
            alt={product.name}
            className="aspect-[4/3] w-full rounded-md"
            imgClassName={cn(
              "transition-transform duration-200 group-hover:scale-105",
              outOfStock && "grayscale",
            )}
          />
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-2 text-sm font-semibold">
            {product.name}
          </span>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`View details for ${product.name}`}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
              >
                <Info className="size-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-64 text-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1.5">
                <p className="font-semibold leading-none">{product.name}</p>
                <p className="text-xs text-muted-foreground">
                  {product.shortName}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground">Price</span>
                  <span className="font-medium">Rs. {price}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">In Stock</span>
                  <span className="font-medium">{stockQty}</span>
                </div>
                {product.batches?.length > 0 && (
                  <div className="border-t pt-1.5">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">
                      Batches
                    </p>
                    {product.batches.map((batch) => (
                      <div
                        key={batch.id}
                        className="flex items-center justify-between rounded px-1 py-0.5 text-xs"
                      >
                        <span className="font-mono">{batch.batchNumber}</span>
                        <span className="flex items-center gap-2">
                          <span>Rs. {batch.price}</span>
                          <span
                            className={cn(
                              "text-muted-foreground",
                              batch.quantity <= 0 && "text-destructive",
                            )}
                          >
                            {batch.quantity} in stock
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <span className="truncate text-xs text-muted-foreground">
          {product.category?.name ?? "—"}
        </span>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-1">
          <span className="text-sm font-bold tabular-nums text-primary">
            Rs. {price}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs tabular-nums",
              outOfStock
                ? "bg-destructive/10 text-destructive"
                : lowStock
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {outOfStock ? "Out of stock" : `Qty: ${stockQty}`}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
