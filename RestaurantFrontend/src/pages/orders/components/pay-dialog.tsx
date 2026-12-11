import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SelectCommand from "@/components/common/select-command";
import { QUERY_KEYS } from "@/lib/query-keys";
import type { T_DiscountType, T_BillData } from "@/pages/billing/types/types";
import { payOrder } from "../service/service";

const DISCOUNT_OPTIONS = [
  { label: "Percentage", value: "Percentage" },
  { label: "Flat", value: "Exact" },
];

/**
 * Settle an order: optional discount, amount due, then POST /order/:id/pay.
 * On success the caller shows the shared bill receipt dialog.
 *
 * The form body is a separate component mounted only while the dialog is
 * open, so its discount state starts fresh every time (no reset effect).
 */
const PayDialog = ({
  open,
  onOpenChange,
  orderId,
  total,
  onPaid,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  total: number;
  onPaid: (bill: T_BillData) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm">
      <DialogHeader>
        <DialogTitle>Settle Order</DialogTitle>
      </DialogHeader>
      {open && (
        <PayForm
          orderId={orderId}
          total={total}
          onPaid={onPaid}
          onOpenChange={onOpenChange}
        />
      )}
    </DialogContent>
  </Dialog>
);

const PayForm = ({
  orderId,
  total,
  onPaid,
  onOpenChange,
}: {
  orderId: string;
  total: number;
  onPaid: (bill: T_BillData) => void;
  onOpenChange: (open: boolean) => void;
}) => {
  const qc = useQueryClient();
  const [discountType, setDiscountType] = useState<T_DiscountType>("Percentage");
  const [discount, setDiscount] = useState(0);

  const discountAmount =
    discountType === "Percentage"
      ? Math.round(total * Math.min(discount, 100)) / 100
      : Math.min(discount, total);
  const payable = Math.max(0, Math.round((total - discountAmount) * 100) / 100);

  const payMutation = useMutation({
    mutationFn: () =>
      payOrder({ id: orderId, discountType, discount: discount || 0 }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.ORDER] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.ORDER_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.TABLE_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.BILL_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.TOTAL_SALES] });
      onOpenChange(false);
      onPaid(res.data);
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(error.response?.data?.message ?? "Failed to settle order.");
    },
  });

  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Order total</span>
          <span className="tabular-nums">Rs. {total.toLocaleString()}</span>
        </div>
        {discountAmount > 0 && (
          <div className="mt-1 flex items-center justify-between">
            <span className="text-muted-foreground">
              Discount
              {discountType === "Percentage" ? ` (${discount}%)` : ""}
            </span>
            <span className="tabular-nums text-destructive">
              - Rs. {discountAmount.toLocaleString()}
            </span>
          </div>
        )}
        <div className="mt-1.5 flex items-center justify-between border-t pt-1.5">
          <span className="font-medium text-muted-foreground">Payable</span>
          <span className="text-lg font-bold tabular-nums">
            Rs. {payable.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="pay-discount-type">
            Discount Type
          </label>
          <SelectCommand
            options={DISCOUNT_OPTIONS}
            value={discountType}
            onChange={(value) => setDiscountType(value as T_DiscountType)}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="pay-discount">
            Discount
          </label>
          <Input
            id="pay-discount"
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Eg: 5% or Rs.100"
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value) || 0)}
            onFocus={(e) => e.target.select()}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button
          type="button"
          loading={payMutation.isPending}
          onClick={() => payMutation.mutate()}
        >
          Collect Rs. {payable.toLocaleString()}
        </Button>
      </div>
    </div>
  );
};

export default PayDialog;
