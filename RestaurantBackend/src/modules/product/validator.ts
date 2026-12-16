import { PRODUCT_IMAGE_PATH } from "@/lib/upload";
import z from "zod";

/** Shared numeric rules for an item's price, cost and stock. */
const priceField = (message: string) =>
  z.number({ message }).nonnegative("Price cannot be negative");
const quantityField = z
  .number({ message: "Quantity is required" })
  .nonnegative("Quantity cannot be negative");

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
  /// Selling price per unit, charged on bills and orders.
  price: z
    .number({ message: "Selling price is required" })
    .positive("Selling price must be a positive number"),
  /// Purchase / cost price per unit, used for profit reports.
  costPrice: z
    .number({ message: "Cost price is required" })
    .nonnegative("Cost price cannot be negative"),
  /// Units in stock. The form always sends this; defaults to 0.
  quantity: quantityField.default(0),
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
});

// Updates may change price, cost and stock too; all three stay optional so
// partial edits (e.g. from the assistant) leave the other fields untouched.
export const productUpdateInputSchema = productCreateInputSchema
  .omit({ price: true, costPrice: true, quantity: true })
  .extend({
    price: z
      .number()
      .positive("Selling price must be a positive number")
      .optional(),
    costPrice: priceField("Invalid cost price").optional(),
    quantity: quantityField.optional(),
  });

export type T_ProductCreateInput = z.infer<typeof productCreateInputSchema>;
export type T_ProductUpdateInput = z.infer<typeof productUpdateInputSchema>;

export const validateProductCreate = (data: unknown) =>
  productCreateInputSchema.parse(data);
export const validateProductUpdate = (data: unknown) =>
  productUpdateInputSchema.parse(data);
