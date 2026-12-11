// components/category/schema/category-schema.ts
import { z } from "zod";

export const CategorySchema = z.object({
  name: z
    .string({ message: "Name is required" })
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  shortName: z
    .string({ message: "Short name is required" })
    .min(1, "Short name is required")
    .max(5, "Short name must be at most 5 characters"),
  active: z.boolean({ message: "Active must be true or false" }),
});

export type T_CategorySchema = z.infer<typeof CategorySchema>;

export const CategorySchemaDefaultValues: T_CategorySchema = {
  name: "",
  shortName: "",
  active: true,
};