// bill/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { calculateSkipAndTake } from "@/utils/queryFilters";
import { LOW_STOCK_THRESHOLD } from "@/constants/constant";
import {
  effectiveUnitPrice,
  loadApplicableOffers,
  type T_DiscountableProduct,
} from "@/utils/discounts";
import { T_BillCreateInput, T_BillLine } from "./validator";

const billInclude = {
  billItems: {
    include: {
      product: { include: { category: true } },
    },
  },
  user: {
    select: { id: true, username: true, email: true },
  },
} satisfies Prisma.BillInclude;

// Exported so the order module can price items and manage stock with the
// exact same rules as counter bills.
export const round2 = (n: number) => Math.round(n * 100) / 100;

export const calcFinalAmount = (
  total: number,
  discountType: "Exact" | "Percentage",
  discount: number,
) => {
  if (discountType === "Percentage") {
    if (discount > 100)
      throw new ValidationError({
        discount: "Percentage discount cannot exceed 100",
      });
    return round2(total - (total * discount) / 100);
  }
  if (discount > total)
    throw new ValidationError({
      discount: "Discount cannot be greater than the bill total",
    });
  return round2(total - discount);
};

const isUniqueError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

export const buildBillItems = async (lines: T_BillLine[], userId: string) => {
  // Combine duplicate lines for the same item into one quantity.
  const byProduct = new Map<string, number>();
  for (const line of lines) {
    byProduct.set(
      line.productId,
      (byProduct.get(line.productId) ?? 0) + line.quantity,
    );
  }

  const productIds = [...byProduct.keys()];
  const [products, offers] = await Promise.all([
    prismaMain.product.findMany({
      where: { id: { in: productIds }, userId },
      include: { category: { select: { active: true } } },
    }),
    loadApplicableOffers(userId),
  ]);

  const productsById = new Map(products.map((product) => [product.id, product]));

  let total = 0;
  const items: {
    productId: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[] = [];

  for (const [productId, rawQuantity] of byProduct) {
    const product = productsById.get(productId);
    if (!product)
      throw new ValidationError({
        products: "One or more items not found or don't belong to this user",
      });
    if (!product.active || product.category?.active === false)
      throw new ValidationError({
        products: `${product.name} is not available for sale right now`,
      });

    const quantity = round2(rawQuantity);
    if (product.quantity < quantity)
      throw new ValidationError({
        products: `Insufficient stock for ${product.name}. Available: ${product.quantity}, needed: ${quantity}`,
      });

    const priced = effectiveUnitPrice(
      product as unknown as T_DiscountableProduct,
      product.price,
      offers,
    );
    const unitPrice = priced.unitPrice;
    const itemTotal = round2(unitPrice * quantity);
    total += itemTotal;
    items.push({ productId, quantity, unitPrice, total: itemTotal });
  }

  return { items, total: round2(total) };
};

export const takeStock = async (
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number }[],
) => {
  for (const item of items) {
    const result = await tx.product.updateMany({
      where: { id: item.productId, quantity: { gte: item.quantity } },
      data: { quantity: { decrement: item.quantity } },
    });
    if (result.count === 0) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { name: true, quantity: true },
      });
      throw new ValidationError({
        quantity: `Insufficient stock for ${product?.name ?? "an item"}. Available: ${product?.quantity ?? 0}`,
      });
    }
  }
};

export const returnStock = async (
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number }[],
) => {
  for (const item of items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { quantity: { increment: item.quantity } },
    });
  }
};

export const BillService = {
  index: async (pageNumber: number, limitNumber: number, userId: string) => {
    const skip = (pageNumber - 1) * limitNumber;
    const take = limitNumber;
    const bills = await prismaMain.bill.findMany({
      where: { userId },
      include: billInclude,
      skip,
      take,
      orderBy: { createdAt: "desc" },
    });
    const totalBills = await prismaMain.bill.count({ where: { userId } });
    return {
      bills,
      pagination: { page: pageNumber, limit: limitNumber, total: totalBills },
    };
  },

  getBestSelling: async (
    pageNumber: number,
    limitNumber: number,
    userId: string,
  ) => {
    const grouped = await prismaMain.billItem.groupBy({
      by: ["productId"],
      where: { bill: { userId } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
    });
    const productIds = grouped.map((row) => row.productId);
    const products = await prismaMain.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        shortName: true,
        price: true,
      },
    });
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );
    const rows = grouped
      .map((row) => {
        const product = productsById.get(row.productId);
        if (!product) return null;
        return {
          productId: row.productId,
          totalQuantitySold: row._sum.quantity ?? 0,
          product: {
            id: product.id,
            name: product.name,
            shortName: product.shortName,
            price: product.price,
          },
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);
    const { skip, take } = calculateSkipAndTake(pageNumber, limitNumber);
    return {
      bestSellers: rows.slice(
        skip,
        take === undefined ? undefined : skip + take,
      ),
      pagination: { page: pageNumber, limit: limitNumber, total: rows.length },
    };
  },

  getStockAlert: async (userId: string) => {
    const products = await prismaMain.product.findMany({
      where: { userId },
      orderBy: { name: "asc" },
    });
    return products
      .map((product) => ({
        id: product.id,
        name: product.name,
        shortName: product.shortName,
        price: product.price,
        quantity: product.quantity,
        categoryId: product.categoryId,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      }))
      .filter((product) => product.quantity <= LOW_STOCK_THRESHOLD);
  },

  create: async (data: T_BillCreateInput, userId: string) => {
    const { discountType, discount, products } = data;
    const { items, total } = await buildBillItems(products, userId);
    const finalBillAmount = calcFinalAmount(total, discountType, discount);

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await prismaMain.$transaction(async (tx) => {
          await takeStock(tx, items);

          // billNumber is globally unique, so look at ALL bills, not just this user's
          const last = await tx.bill.findFirst({
            orderBy: { billNumber: "desc" },
            select: { billNumber: true },
          });

          return await tx.bill.create({
            data: {
              userId,
              billNumber: (last?.billNumber ?? 0) + 1,
              discountType,
              discount,
              total,
              finalBillAmount,
              billItems: { createMany: { data: items } },
            },
            include: billInclude,
          });
        });
      } catch (error) {
        if (isUniqueError(error)) {
          // another bill took this number first; the transaction rolled back
          // (including stock), so just retry with a fresh read
          continue;
        }
        throw error;
      }
    }

    throw new CustomError(
      "Could not generate bill number, please try again",
      500,
    );
  },

  getById: async (billId: string, userId: string) => {
    const bill = await prismaMain.bill.findFirst({
      where: { id: billId, userId },
      include: billInclude,
    });
    if (!bill) throw new CustomError("Bill not found", 404);
    return bill;
  },

  update: async (billId: string, data: T_BillCreateInput, userId: string) => {
    const existingBill = await prismaMain.bill.findFirst({
      where: { id: billId, userId },
      include: { billItems: true },
    });
    if (!existingBill) throw new CustomError("Bill not found", 404);
    const { discountType, discount, products } = data;
    const { items, total } = await buildBillItems(products, userId);
    const finalBillAmount = calcFinalAmount(total, discountType, discount);
    return await prismaMain.$transaction(async (tx) => {
      await returnStock(tx, existingBill.billItems);
      await tx.billItem.deleteMany({ where: { billId } });
      await takeStock(tx, items);
      return await tx.bill.update({
        where: { id: billId },
        data: {
          discountType,
          discount,
          total,
          finalBillAmount,
          billItems: { createMany: { data: items } },
        },
        include: billInclude,
      });
    });
  },

  delete: async (billId: string, userId: string) => {
    const bill = await prismaMain.bill.findFirst({
      where: { id: billId, userId },
      include: { billItems: true },
    });
    if (!bill) throw new CustomError("Bill not found", 404);
    return await prismaMain.$transaction(async (tx) => {
      await returnStock(tx, bill.billItems);
      await tx.billItem.deleteMany({ where: { billId } });
      return await tx.bill.delete({ where: { id: billId } });
    });
  },

  getBillsByDateRange: async (
    userId: string,
    startDate: Date,
    endDate: Date,
    pageNumber: number,
    limitNumber: number,
  ) => {
    const skip = (pageNumber - 1) * limitNumber;
    const take = limitNumber;
    const where: Prisma.BillWhereInput = {
      userId,
      createdAt: { gte: startDate, lte: endDate },
    };
    const bills = await prismaMain.bill.findMany({
      where,
      include: billInclude,
      skip,
      take,
      orderBy: { createdAt: "desc" },
    });
    const total = await prismaMain.bill.count({ where });
    return {
      bills,
      pagination: { page: pageNumber, limit: limitNumber, total },
    };
  },

  getTotalSales: async (userId: string) => {
    const result = await prismaMain.bill.aggregate({
      where: { userId },
      _sum: { finalBillAmount: true },
      _count: true,
    });
    return {
      totalBills: result._count,
      totalSales: result._sum.finalBillAmount ?? 0,
    };
  },

  getBillsByCategory: async (
    userId: string,
    categoryId: string,
    pageNumber: number,
    limitNumber: number,
  ) => {
    const skip = (pageNumber - 1) * limitNumber;
    const take = limitNumber;
    const where: Prisma.BillWhereInput = {
      userId,
      billItems: { some: { product: { categoryId } } },
    };
    const bills = await prismaMain.bill.findMany({
      where,
      include: {
        billItems: {
          where: { product: { categoryId } },
          include: { product: { include: { category: true } } },
        },
        user: { select: { id: true, username: true, email: true } },
      },
      skip,
      take,
      orderBy: { createdAt: "desc" },
    });
    const total = await prismaMain.bill.count({ where });
    return {
      bills,
      pagination: { page: pageNumber, limit: limitNumber, total },
    };
  },
};
