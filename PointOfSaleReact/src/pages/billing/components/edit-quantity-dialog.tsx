import { useEffect, useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner"; // or whichever toast lib you use
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Dispatch, SetStateAction } from "react";
import { round2 } from "../utils/billing-functions";
import { QTY_STEP } from "../constants/billing";
import type { T_ShowBillingItem, T_BillingItem } from "../types/types";
import type { T_EditingItem } from "../hooks/use-billing";

type T_EditQuantityDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: T_EditingItem | null;
  visibleCart: Dispatch<SetStateAction<T_ShowBillingItem[]>>;
  actualCart: Dispatch<SetStateAction<T_BillingItem[]>>;
};

const FORM_ID = "edit-quantity-form";
const PRESETS = [0.2, 0.25, 0.5, 0.75];

const billingEditQuantitySchemaFor = (maxStock: number) =>
  z.object({
    quantity: z
      .string()
      .refine((v) => v !== "" && !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
        message: "Quantity must be greater than 0",
      })
      .refine((v) => round2(parseFloat(v)) === parseFloat(v), {
        message: "Quantity must have at most 2 decimal places",
      })
      .refine((v) => parseFloat(v) <= maxStock, {
        message: `Quantity cannot exceed ${maxStock}`,
      }),
  });

export const EditQuantityDialog: React.FC<T_EditQuantityDialogProps> = ({
  open,
  onOpenChange,
  editingItem,
  visibleCart,
  actualCart,
}) => {
  const row = editingItem?.visible ?? null;
  const inputRef = useRef<HTMLInputElement>(null);

  const maxStock = row ? row.stockQuantity : 0;
  const schema = useMemo(
    () => billingEditQuantitySchemaFor(maxStock),
    [maxStock],
  );

  const form = useForm<{ quantity: string }>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { quantity: "" },
  });

  // Reset only when the dialog opens or a different product is being edited,
  // not on every cart update.
  const productId = row?.productId;
  const rowQty = row?.quantity;
  useEffect(() => {
    if (!open || productId === undefined) return;
    form.reset({ quantity: String(round2(rowQty ?? 0)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, productId]);

  const quantity = form.watch("quantity");
  const parsedQty = parseFloat(quantity);
  const hasQty = !isNaN(parsedQty);

  const setQty = (q: number) =>
    form.setValue("quantity", String(q), {
      shouldValidate: true,
      shouldDirty: true,
    });

  const applyDelta = (delta: number) => {
    const next = round2((hasQty ? parsedQty : 0) + delta);
    if (next <= 0) return;
    if (next > maxStock) {
      toast.error(`Only ${maxStock} unit(s) in stock.`);
      return;
    }
    setQty(next);
  };

  const onSubmit = (data: { quantity: string }) => {
    if (!row) return;
    const qty = round2(parseFloat(data.quantity));
    const update = <T extends { productId: unknown; quantity: number }>(
      prev: T[],
    ) =>
      prev.map((i) =>
        i.productId === row.productId ? { ...i, quantity: qty } : i,
      );
    visibleCart(update);
    actualCart(update);
    onOpenChange(false);
  };

  if (!row) return null;

  const error = form.formState.errors.quantity?.message;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px]"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }}
      >
        <DialogHeader>
          <DialogTitle>{row.productName}</DialogTitle>
          <DialogDescription>
            Rs. {row.price} per unit
            {hasQty && (
              <> · Rs. {round2(row.price * parsedQty).toLocaleString()}</>
            )}
          </DialogDescription>
        </DialogHeader>

        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="mx-auto flex items-center justify-between gap-2 py-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-12 shrink-0"
              aria-label="Decrease quantity"
              onClick={() => applyDelta(-QTY_STEP)}
              disabled={!hasQty || parsedQty - QTY_STEP <= 0}
            >
              −
            </Button>

            <Input
              ref={inputRef}
              id="edit-quantity"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={quantity}
              placeholder="1"
              className="h-10 w-[6rem] text-center font-semibold tabular-nums"
              onChange={(e) => {
                // digits and a single dot, max 2 decimals
                const m = e.target.value
                  .replace(/[^0-9.]/g, "")
                  .match(/^\d*\.?\d{0,2}/);
                form.setValue("quantity", m ? m[0] : "", {
                  shouldValidate: true,
                });
              }}
            />

            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-12 shrink-0"
              aria-label="Increase quantity"
              onClick={() => applyDelta(QTY_STEP)}
            >
              +
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-2 py-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyDelta(p)}
                className="rounded-md border border-input px-3 py-1.5 text-sm tabular-nums hover:bg-accent"
              >
                +{p.toFixed(2)}
              </button>
            ))}
          </div>

          <p className="mx-auto mt-1 mb-4 min-h-5 text-sm text-center text-destructive">
            {error}
          </p>
        </form>

        <DialogFooter className="flex items-center gap-2 -mx-4 px-4 py-3 border-t bg-muted/50 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          {/* Outside the <form>, so link it with the form attribute */}
          <Button
            type="submit"
            form={FORM_ID}
            disabled={!form.formState.isValid}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
