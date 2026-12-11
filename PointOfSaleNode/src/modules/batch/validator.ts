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
    .number({ message: "Price is required" })
    .positive("Price must be a positive number"),
  quantity: z
    .number({ message: "Quantity is required" })
    // Any number with up to 2 decimals is accepted.
    .nonnegative("Quantity cannot be negative")
    .default(0),
  active: z.boolean({ message: "Active must be true or false" }).optional(),
});

export type T_BatchCreateInput = z.infer<typeof batchCreateInputSchema>;

export const batchUpdateInputSchema = z.object({
  batchNumber: z.string().max(50).optional(),
  costPrice: z
    .number()
    .positive("Cost price must be a positive number")
    .optional(),
  price: z.number().positive("Price must be a positive number").optional(),
  quantity: z
    .number()
    // Any number with up to 2 decimals is accepted.
    .nonnegative("Quantity cannot be negative")
    .optional(),
  active: z.boolean({ message: "Active must be true or false" }).optional(),
});

export type T_BatchUpdateInput = z.infer<typeof batchUpdateInputSchema>;

export const validateBatchCreate = (data: T_BatchCreateInput) => {
  return batchCreateInputSchema.parse(data);
};

export const validateBatchUpdate = (data: T_BatchUpdateInput) => {
  return batchUpdateInputSchema.parse(data);
};
