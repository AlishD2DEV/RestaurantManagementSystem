import z from "zod";

// "Exact" is a flat discount, "Percentage" a share. Both match the
// DiscountType values used across the API.
export const offerCreateInputSchema = z
  .object({
    name: z
      .string({ message: "Offer name is required" })
      .min(1, "Offer name is required")
      .max(100, "Offer name must be at most 100 characters"),
    description: z
      .string()
      .max(500, "Description must be at most 500 characters")
      .optional(),
    discountType: z.enum(["Exact", "Percentage"], {
      message: "Discount type must be Exact or Percentage",
    }),
    discountValue: z
      .number({ message: "Discount value is required" })
      .positive("Discount value must be greater than 0"),
    categoryId: z
      .string()
      .min(1, "Category ID is required")
      .optional(),
    productIds: z.array(z.string().min(1)).optional(),
    active: z.boolean().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.discountType === "Percentage" && val.discountValue > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 100",
      });
    }
    if (val.startDate && val.endDate && val.endDate < val.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before the start date",
      });
    }
    if (!val.categoryId && (!val.productIds || val.productIds.length === 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["productIds"],
        message: "An offer needs at least one category or product",
      });
    }
  });

export const offerUpdateInputSchema = offerCreateInputSchema;

export type T_OfferCreateInput = z.infer<typeof offerCreateInputSchema>;
export type T_OfferUpdateInput = z.infer<typeof offerUpdateInputSchema>;

export const validateOfferCreate = (data: unknown) =>
  offerCreateInputSchema.parse(data);
export const validateOfferUpdate = (data: unknown) =>
  offerUpdateInputSchema.parse(data);
