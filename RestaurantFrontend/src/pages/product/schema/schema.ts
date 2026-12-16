// schema/schema.ts
import { z } from "zod";

export const ProductSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  shortName: z.string().min(1, "Short name is required").max(5),
  categoryId: z.string().min(1, "Category is required"),
  price: z
    .number({ message: "Selling price is required" })
    .positive("Selling price must be positive"),
  costPrice: z
    .number({ message: "Cost price is required" })
    .nonnegative("Cost price cannot be negative"),
  quantity: z
    .number({ message: "Quantity is required" })
    .nonnegative("Quantity cannot be negative"),
  image: z.string().max(2048).nullable().optional(),
  /** lucide icon slug from the shared registry; shown when there's no image. */
  icon: z.string().max(64).nullable().optional(),
  active: z.boolean({ message: "Active must be true or false" }),
});

export type T_ProductSchema = z.infer<typeof ProductSchema>;

export type T_ProductWithId = T_ProductSchema & {
  id: string;
  discountType: "Exact" | "Percentage" | null;
  discount: number | null;
  createdAt: string;
  updatedAt: string;
};
