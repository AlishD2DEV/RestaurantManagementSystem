// schema/schema.ts
import { z } from "zod";

// Mirrors the backend's offerCreateInputSchema so the form and the API
// agree on what a valid offer is.
export const OfferSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(100),
    description: z.string().max(500, "Description is too long").optional(),
    discountType: z.enum(["Exact", "Percentage"], {
      message: "Discount type must be Exact or Percentage",
    }),
    discountValue: z
      .number({ message: "Discount value is required" })
      .positive("Discount value must be greater than 0"),
    categoryId: z.string().optional(),
    productIds: z.array(z.string()).optional(),
    active: z.boolean().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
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

export type T_OfferSchema = z.infer<typeof OfferSchema>;
