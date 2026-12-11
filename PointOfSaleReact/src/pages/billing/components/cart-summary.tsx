import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import SelectCommand from "@/components/common/select-command";
import { cn } from "@/lib/utils";
import type { UseFormReturn } from "react-hook-form";
import type {
  T_BillingItemSchema,
  T_BillingItemSchemaInput,
} from "../schema/schema";
import type { T_DiscountType } from "../types/types";

/**
 * The money side of the cart: subtotal, discount and the payable amount,
 * plus the discount controls and the checkout actions.
 *
 * The discount is applied live so the customer sees what they will pay
 * before the bill is created.
 */
const CartSummary = ({
  form,
  subtotal,
  discountAmount,
  payable,
  discountType,
  discountValue,
  onClear,
  isPending,
  className,
}: {
  form: UseFormReturn<T_BillingItemSchemaInput, unknown, T_BillingItemSchema>;
  subtotal: number;
  discountAmount: number;
  payable: number;
  discountType: T_DiscountType;
  discountValue: number;
  onClear: () => void;
  isPending: boolean;
  className?: string;
}) => {
  // A flat discount larger than the bill would be rejected by the server.
  const flatDiscountTooLarge =
    discountType === "Exact" && discountValue > subtotal && subtotal > 0;

  return (
    <div className={cn("shrink-0 space-y-3", className)}>
      <div className="space-y-1.5 rounded-lg bg-muted/50 px-3 py-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="tabular-nums">Rs. {subtotal.toLocaleString()}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Discount
              {discountType === "Percentage" && discountValue > 0
                ? ` (${discountValue}%)`
                : ""}
            </span>
            <span className="tabular-nums text-destructive">
              - Rs. {discountAmount.toLocaleString()}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between border-t pt-1.5">
          <span className="text-sm font-medium text-muted-foreground">
            Payable
          </span>
          <span className="text-lg font-bold tabular-nums text-foreground">
            Rs. {payable.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="discountType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Discount Type</FormLabel>
              <FormControl>
                <SelectCommand
                  options={[
                    { label: "Percentage", value: "Percentage" },
                    { label: "Flat", value: "Exact" },
                  ]}
                  value={field.value as string}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="discount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Discount</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder="Eg: 5% or Rs.100"
                  value={field.value as number}
                  onChange={field.onChange}
                  onFocus={(e) => e.target.select()}
                />
              </FormControl>
              {flatDiscountTooLarge && (
                <p className="-mt-1.5 text-sm font-normal leading-0 pt-0.5 text-destructive">
                  Discount cannot be greater than the bill total
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="flex items-center justify-end gap-2 border-t pt-3">
        <Button
          type="button"
          variant="secondary"
          className="flex-1 sm:flex-none"
          disabled={isPending}
          onClick={onClear}
        >
          Clear
        </Button>
        <Button
          type="submit"
          className="flex-1 sm:flex-none"
          loading={isPending}
          disabled={isPending}
        >
          {isPending ? "Creating..." : "Create Bill"}
        </Button>
      </div>
    </div>
  );
};

export default CartSummary;
