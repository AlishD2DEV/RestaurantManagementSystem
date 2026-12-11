import z from "zod";

export const batchCreateInputSchema = z.object({
  productId: z
    .string({ message: "Product ID is required" })
    .min(1, "Product ID is required"),
  // An empty value means "let the server generate the batch number"
  batchNumber: z
    .string()
    .max(50, "Batch number must be at most 50 characters")
    .optional(),
  costPrice: z
    .number({ message: "Cost price is required" })
    .positive("Cost price must be a positive number"),
  price: z
    .number({ message: "Selling price is required" })
    .positive("Price must be a positive number"),
  quantity: z
    .number({ message: "Quantity is required" })
    // Quantity is stored as a Decimal and accepts up to 2 decimal places.
    .nonnegative("Quantity cannot be negative"),
  active: z.boolean({ message: "Active must be true or false" }),
});

export const batchUpdateInputSchema = z.object({
  batchNumber: z
    .string()
    .max(50, "Batch number must be at most 50 characters")
    .optional(),
  costPrice: z
    .number({ message: "Cost price is required" })
    .positive("Cost price must be a positive number")
    .optional(),
  price: z
    .number({ message: "Selling price is required" })
    .positive("Price must be a positive number")
    .optional(),
  quantity: z
    .number({ message: "Quantity is required" })
    // Quantity is stored as a Decimal and accepts up to 2 decimal places.
    .nonnegative("Quantity cannot be negative")
    .optional(),
  active: z.boolean({ message: "Active must be true or false" }).optional(),
});

export type T_BatchCreateInput = z.infer<typeof batchCreateInputSchema>;
export type T_BatchUpdateInput = z.infer<typeof batchUpdateInputSchema>;
