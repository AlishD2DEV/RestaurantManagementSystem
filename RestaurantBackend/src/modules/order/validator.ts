import z from "zod";
import { billLineSchema } from "@/modules/bill/validator";

export const ACTIVE_ORDER_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "SERVED",
] as const;

export const orderCreateInputSchema = z.object({
  tableId: z.string().min(1, "Table ID is required"),
  /// Waiter taking the order. Defaults to the caller.
  waiterId: z.string().min(1).optional(),
  notes: z.string().max(500, "Notes must be at most 500 characters").optional(),
  products: z.array(billLineSchema).min(1, "At least one product is required"),
});

export const orderItemsInputSchema = z.object({
  products: z.array(billLineSchema).min(1, "At least one product is required"),
});

/// The allowed status flow. Each move stamps its time field in the service:
/// OPEN -> IN_PROGRESS (startedAt) -> SERVED (servedAt) -> CLOSED (closedAt),
/// and OPEN|IN_PROGRESS -> CANCELLED (stock returned, table freed).
export const orderStatusInputSchema = z.object({
  status: z.enum(["IN_PROGRESS", "SERVED", "CLOSED", "CANCELLED"], {
    message:
      "Status must be IN_PROGRESS, SERVED, CLOSED or CANCELLED",
  }),
});

export const orderPayInputSchema = z
  .object({
    discountType: z
      .enum(["Exact", "Percentage"], {
        message: "Discount type must be Exact or Percentage",
      })
      .default("Exact"),
    discount: z
      .number({ message: "Discount is required" })
      .nonnegative("Discount cannot be negative")
      .default(0),
  })
  .superRefine((val, ctx) => {
    if (val.discountType === "Percentage" && val.discount > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discount"],
        message: "Percentage discount cannot exceed 100",
      });
    }
  });

export type T_OrderCreateInput = z.infer<typeof orderCreateInputSchema>;
export type T_OrderItemsInput = z.infer<typeof orderItemsInputSchema>;
export type T_OrderStatusInput = z.infer<typeof orderStatusInputSchema>;
export type T_OrderPayInput = z.infer<typeof orderPayInputSchema>;

export const validateOrderCreate = (data: unknown) =>
  orderCreateInputSchema.parse(data);
export const validateOrderItems = (data: unknown) =>
  orderItemsInputSchema.parse(data);
export const validateOrderStatus = (data: unknown) =>
  orderStatusInputSchema.parse(data);
export const validateOrderPay = (data: unknown) =>
  orderPayInputSchema.parse(data);
