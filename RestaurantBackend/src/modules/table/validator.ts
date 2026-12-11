import z from "zod";

export const tableCreateInputSchema = z.object({
  number: z
    .number({ message: "Table number is required" })
    .int("Table number must be an integer")
    .positive("Table number must be a positive integer"),
  capacity: z
    .number()
    .int("Capacity must be an integer")
    .min(1, "Capacity must be at least 1")
    .max(200, "Capacity must be at most 200")
    .optional(),
});

export const tableUpdateInputSchema = z.object({
  number: z
    .number()
    .int("Table number must be an integer")
    .positive("Table number must be a positive integer")
    .optional(),
  capacity: z
    .number()
    .int("Capacity must be an integer")
    .min(1, "Capacity must be at least 1")
    .max(200, "Capacity must be at most 200")
    .optional(),
  // The order flow flips this automatically; manual changes are only allowed
  // while the table has no active order.
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED"]).optional(),
});

export type T_TableCreateInput = z.infer<typeof tableCreateInputSchema>;
export type T_TableUpdateInput = z.infer<typeof tableUpdateInputSchema>;

export const validateTableCreate = (data: unknown) =>
  tableCreateInputSchema.parse(data);
export const validateTableUpdate = (data: unknown) =>
  tableUpdateInputSchema.parse(data);
