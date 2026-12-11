import { PRODUCT_IMAGE_PATH } from "@/lib/upload";
import z from "zod";


export const productCreateInputSchema = z.object({
  name: z
    .string({ message: "Name is required" })
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  shortName: z
    .string({ message: "Short name is required" })
    .min(1, "Short name is required")
    .max(5, "Short name must be at most 5 characters"),
  categoryId: z
    .string({ message: "Category ID is required" })
    .min(1, "Category ID is required"),
  // The product's own discount, applied to its cart line at billing.
  // `null` clears an existing discount; omitting the field leaves it as it is.
  discountType: z
    .enum(["Exact", "Percentage"], {
      message: "Discount type must be Exact or Percentage",
    })
    .nullable()
    .optional(),
  discount: z
    .number()
    .nonnegative("Discount cannot be negative")
    .nullable()
    .optional(),
  // Relative path returned by POST /product/image (e.g. /uploads/products/<id>.webp).
  // "" or null clears the image; omitting the field leaves it as it is.
  image: z
    .union([
      z.literal("").transform(() => null),
      z.string().regex(PRODUCT_IMAGE_PATH, "Invalid product image"),
    ])
    .nullable()
    .optional(),
  // Alternative to an uploaded image: a lucide icon slug from the shared
  // registry (e.g. "milk", "shopping-cart"). "" or null clears it;
  // omitting the field leaves it as it is. The form keeps image and icon
  // mutually exclusive.
  icon: z
    .union([
      z.literal("").transform(() => null),
      z
        .string()
        .regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Invalid icon name"),
    ])
    .nullable()
    .optional(),
  // Omitted on create -> active; omitted on update -> left as it is.
  active: z.boolean({ message: "Active must be true or false" }).optional(),
  batch: z
    .object({
      costPrice: z
        .number({ message: "Cost price is required" })
        .positive("Cost price must be a positive number"),
      price: z
        .number({ message: "Price is required" })
        .positive("Price must be a positive number"),
      // Quantity is stored as a Decimal (see Batch/BillItem columns) and is
      // accepted with up to 2 decimal places.
      quantity: z
        .number({ message: "Quantity is required" })
        .nonnegative("Quantity cannot be negative")
        .default(0),
    })
    .optional(),
});

// Updates can't carry a batch (use the /batch endpoints for stock and prices).
// The discount fields stay optional, so omitting them leaves a product's
// discount untouched.
export const productUpdateInputSchema = productCreateInputSchema.omit({
  batch: true,
});

export type T_ProductCreateInput = z.infer<typeof productCreateInputSchema>;
export type T_ProductUpdateInput = z.infer<typeof productUpdateInputSchema>;

export const validateProductCreate = (data: unknown) =>
  productCreateInputSchema.parse(data);
export const validateProductUpdate = (data: unknown) =>
  productUpdateInputSchema.parse(data);
