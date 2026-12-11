import z from "zod";

// "Exact" is a flat discount; it must match the backend DiscountType enum.
export const billingItemSchema = z
  .object({
    discountType: z.enum(["Percentage", "Exact"]),
    discount: z.coerce.number(),
  })
  .refine(
    (data) => {
      if (data.discountType === "Percentage") {
        return data.discount >= 0 && data.discount <= 100;
      }
      // Exact
      return data.discount >= 0;
    },
    {
      message:
        "Discount must be between 0 and 100 for Percentage, or non-negative for Exact",
      path: ["discount"],
    },
  );

export type T_BillingItemSchema = z.infer<typeof billingItemSchema>;
export type T_BillingItemSchemaInput = z.input<typeof billingItemSchema>;
