import z from "zod";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Category -> Product -> Batch each carry an `active` flag.
 *
 * Deactivating a parent never rewrites its children: the children simply stop
 * being sellable while the parent is off, and come back exactly as they were
 * when it is switched on again. "Sellable" therefore means the row AND every
 * ancestor above it are active.
 */
export const sellableProduct = {
  active: true,
  category: { active: true },
} satisfies Prisma.ProductWhereInput;

export const sellableBatch = {
  active: true,
  product: sellableProduct,
} satisfies Prisma.BatchWhereInput;

/** `?active=true|false` on a list endpoint. Anything else means "no filter". */
export const parseActiveQuery = (value: unknown): boolean | undefined => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

/**
 * `?status=active|inactive` on a management list: filters on the row's OWN
 * flag (unlike `?active=true`, which means "sellable"). Omitted = all rows.
 */
export const parseStatusQuery = (value: unknown): boolean | undefined => {
  if (value === "active") return true;
  if (value === "inactive") return false;
  return undefined;
};

/** Body of `PATCH /:id/status`. Omit `active` to flip the current value. */
export const statusInputSchema = z.object({
  active: z.boolean({ message: "Active must be true or false" }).optional(),
});

export type T_StatusInput = z.infer<typeof statusInputSchema>;

export const validateStatusInput = (data: unknown) =>
  statusInputSchema.parse(data ?? {});

export const nextActive = (current: boolean, requested?: boolean) =>
  requested ?? !current;
