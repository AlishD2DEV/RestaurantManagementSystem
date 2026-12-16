import z from "zod";

/** Round a number to 2 decimal places (matches frontend round2). */
const round2 = (n: number) => Math.round(n * 100) / 100;

// A bill line always names the item and the quantity sold. Price and stock
// live on the item itself.
export const billLineSchema = z.object({
  productId: z.string().min(1, "Item ID is required"),
  quantity: z
    .number({ message: "Quantity is required" })
    .positive("Quantity must be greater than 0")
    .refine((val) => round2(val) === val, {
      message: "Quantity must have at most 2 decimal places",
    }),
});

export const billCreateInputSchema = z
  .object({
    discountType: z.enum(["Exact", "Percentage"], {
      message: "Discount type must be Exact or Percentage",
    }),
    discount: z
      .number({ message: "Discount is required" })
      .nonnegative("Discount cannot be negative")
      .default(0),
    products: z.array(billLineSchema).min(1, "At least one item is required"),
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

export type T_BillCreateInput = z.infer<typeof billCreateInputSchema>;
export type T_BillLine = z.infer<typeof billLineSchema>;

export const validateBillCreate = (data: unknown) =>
  billCreateInputSchema.parse(data);
