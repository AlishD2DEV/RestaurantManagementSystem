import z from "zod";

/** Round a number to 2 decimal places (matches frontend round2). */
const round2 = (n: number) => Math.round(n * 100) / 100;

// A bill line may reference a specific batch, or just a product when the
// caller works at the product level and the backend picks the batch.
// Exported: the order module prices its items with the same line shape.
export const billLineSchema = z
  .object({
    batchId: z.string().min(1, "Batch ID is required").optional(),
    productId: z.string().min(1, "Product ID is required").optional(),
    // Batch number the client generated when the product was selected. It is
    // a preference: when it names a batch of that product that can cover the
    // whole line, that batch is used.
    batchNumber: z.string().min(1).max(50).optional(),
    quantity: z
      .number({ message: "Quantity is required" })
      .positive("Quantity must be greater than 0")
      .refine((val) => round2(val) === val, {
        message: "Quantity must have at most 2 decimal places",
      }),
  })
  .refine((line) => line.batchId || line.productId, {
    message: "Either a batch ID or a product ID is required",
    path: ["batchId"],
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
    products: z.array(billLineSchema).min(1, "At least one product is required"),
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
