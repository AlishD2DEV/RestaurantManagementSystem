import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { dateStamp } from "@/utils/batchNumber";
import { T_ProductCreateInput, T_ProductUpdateInput } from "./validator";

import {
  calculateSkipAndTake,
  containsInsensitive,
} from "@/utils/queryFilters";
import { resolveSellingPrice } from "@/utils/pricing";
import { nextActive, sellableProduct } from "@/utils/activeStatus";
import {
  effectiveUnitPrice,
  loadApplicableOffers,
  round2,
  type T_DiscountableProduct,
  type T_OfferWithProducts,
} from "@/utils/discounts";
import { deleteProductImage } from "@/lib/upload";

const productInclude = (activeOnly = false) =>
  ({
    category: true,
    batches: {
      where: activeOnly ? { active: true } : undefined,
      orderBy: { createdAt: "asc" },
    },
  }) satisfies Prisma.ProductInclude;

const activeWhere = (active?: boolean): Prisma.ProductWhereInput =>
  active === true ? sellableProduct : active === false ? { active: false } : {};

const withBillingFields = <
  T extends {
    batches: {
      costPrice: number;
      price: number;
      quantity: number;
      active: boolean;
    }[];
  },
>(
  product: T,
) => {
  const batches = product.batches;
  const sellable = batches.filter((batch) => batch.active);
  return {
    ...product,
    price: resolveSellingPrice(sellable),
    quantity: sellable.reduce((sum, batch) => sum + batch.quantity, 0),
    batches,
  };
};

const withDiscountedPrice = <
  T extends {
    id: string;
    categoryId: string;
    discountType?: string | null;
    discount?: number | null;
    price: number;
  },
>(
  product: T,
  offers: T_OfferWithProducts[],
) => {
  const priced = effectiveUnitPrice(
    product as T_DiscountableProduct,
    product.price,
    offers,
  );
  return {
    ...product,
    listPrice: product.price,
    price: priced.unitPrice,
    discountAmount: priced.discount,
    offerId: priced.offerId,
  };
};

const assertUnique = async (
  userId: string,
  data: { name: string; shortName: string },
  excludeId?: string,
) => {
  const clash = await prismaMain.product.findFirst({
    where: {
      userId,
      ...(excludeId && { id: { not: excludeId } }),
      OR: [{ name: data.name }, { shortName: data.shortName }],
    },
  });
  if (!clash) return;
  const fields: Record<string, string> = {};
  if (clash.name === data.name)
    fields.name = "Product with the same name already exists";
  if (clash.shortName === data.shortName)
    fields.shortName = "Product with the same short name already exists";
  throw new ValidationError(fields);
};

const assertCategory = async (categoryId: string, userId: string) => {
  const category = await prismaMain.category.findFirst({
    where: { id: categoryId, userId },
  });
  if (!category) throw new CustomError("Category not found", 404);
};

export const ProductService = {
  index: async (
    page: number,
    limit: number,
    search: string,
    userId: string,
    active?: boolean,
    status?: boolean,
  ) => {
    const { skip, take } = calculateSkipAndTake(page || 1, limit || 15);

    // FIXED: Search by product name, shortName AND category name/shortName for billing page
    const where: Prisma.ProductWhereInput = {
      userId,
      ...activeWhere(active),
      ...(status !== undefined && { active: status }),
      ...(search
        ? {
            OR: [
              { name: containsInsensitive(search) },
              { shortName: containsInsensitive(search) },
              { category: { name: containsInsensitive(search) } },
              { category: { shortName: containsInsensitive(search) } },
            ],
          }
        : {}),
    };

    const products = await prismaMain.product.findMany({
      where,
      skip,
      take,
      include: productInclude(active === true),
      orderBy: { name: "asc" },
    });
    const total = await prismaMain.product.count({ where });
    const offers = await loadApplicableOffers(userId);

    return {
      products: products
        .map(withBillingFields)
        .map((product) => withDiscountedPrice(product, offers)),
      pagination: { page, limit, total },
    };
  },

  create: async (data: T_ProductCreateInput, userId: string) => {
    const { name, shortName, categoryId, batch } = data;
    await assertUnique(userId, { name, shortName });
    await assertCategory(categoryId, userId);

    return await prismaMain.product.create({
      data: {
        name,
        shortName,
        categoryId,
        userId,
        discountType: data.discountType ?? null,
        discount: data.discount ?? null,
        image: data.image ?? null,
        icon: data.icon ?? null,
        active: data.active,
        ...(batch && {
          batches: {
            create: {
              batchNumber: `${dateStamp()}-01`,
              costPrice: batch.costPrice,
              price: batch.price,
              quantity: batch.quantity,
            },
          },
        }),
      },
      include: productInclude(),
    });
  },

  getById: async (productId: string, userId: string) => {
    const product = await prismaMain.product.findFirst({
      where: { id: productId, userId },
      include: productInclude(),
    });
    if (!product) throw new CustomError("Product not found", 404);
    return product;
  },

  update: async (
    productId: string,
    data: T_ProductUpdateInput,
    userId: string,
  ) => {
    const existing = await prismaMain.product.findFirst({
      where: { id: productId, userId },
    });
    if (!existing) throw new CustomError("Product not found", 404);

    await assertCategory(data.categoryId, userId);
    await assertUnique(userId, data, productId);

    // FIXED: Always delete old image if image is updated or removed, guaranteed
    const shouldDeleteOldImage =
      data.image !== undefined && existing.image !== data.image;

    const updated = await prismaMain.product.update({
      where: { id: productId },
      data: {
        name: data.name,
        shortName: data.shortName,
        categoryId: data.categoryId,
        ...(data.discountType !== undefined && {
          discountType: data.discountType,
        }),
        ...(data.discount !== undefined && { discount: data.discount }),
        ...(data.image !== undefined && { image: data.image }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.active !== undefined && { active: data.active }),
      },
      include: productInclude(),
    });

    // Delete old file AFTER successful DB update, always
    if (shouldDeleteOldImage) {
      await deleteProductImage(existing.image);
    }

    return updated;
  },

  getByName: async (name: string, userId: string) =>
    prismaMain.product.findFirst({
      where: { name, userId },
      include: productInclude(),
    }),

  getByShortName: async (shortName: string, userId: string) =>
    prismaMain.product.findFirst({
      where: { shortName, userId },
      include: productInclude(),
    }),

  getByCategoryId: async (
    categoryId: string,
    userId: string,
    active?: boolean,
  ) => {
    const [products, offers] = await Promise.all([
      prismaMain.product.findMany({
        where: { categoryId, userId, ...activeWhere(active) },
        include: productInclude(active === true),
        orderBy: { createdAt: "desc" },
      }),
      loadApplicableOffers(userId),
    ]);

    return products
      .map(withBillingFields)
      .map((product) => withDiscountedPrice(product, offers));
  },

  setStatus: async (productId: string, userId: string, requested?: boolean) => {
    const product = await prismaMain.product.findFirst({
      where: { id: productId, userId },
    });
    if (!product) throw new CustomError("Product not found", 404);

    return await prismaMain.product.update({
      where: { id: productId },
      data: { active: nextActive(product.active, requested) },
      include: productInclude(),
    });
  },

  delete: async (productId: string, userId: string) => {
    const product = await prismaMain.product.findFirst({
      where: { id: productId, userId },
    });
    if (!product) throw new CustomError("Product not found", 404);

    try {
      const deleted = await prismaMain.product.delete({
        where: { id: productId },
      });
      await deleteProductImage(product.image);
      return deleted;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      )
        throw new CustomError(
          "This product has sold batches in bills and can't be deleted",
          400,
        );
      throw error;
    }
  },
};
