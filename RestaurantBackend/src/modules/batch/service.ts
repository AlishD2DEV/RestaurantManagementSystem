// batch/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { dateStamp, startOfToday } from "@/utils/batchNumber";
import { T_BatchCreateInput, T_BatchUpdateInput } from "./validator";
import {
  calculateSkipAndTake,
  containsInsensitive,
} from "@/utils/queryFilters";
import { nextActive, sellableBatch } from "@/utils/activeStatus";

// `active=true`  -> sellable only (batch, its product AND the category are active)
// `active=false` -> batches switched off themselves
// omitted        -> everything (management screens)
const activeWhere = (active?: boolean): Prisma.BatchWhereInput =>
  active === true ? sellableBatch : active === false ? { active: false } : {};

export const BatchService = {
  index: async (
    page: number,
    limit: number,
    search: string,
    userId: string,
    active?: boolean,
    status?: boolean,
  ) => {
    const { skip, take } = calculateSkipAndTake(page || 1, limit || 15);
    const where: Prisma.BatchWhereInput = {
      ...activeWhere(active),
      // Management filter: the batch's own flag only.
      ...(status !== undefined && { active: status }),
      // Search batch number, product name/shortName AND category name/shortName
      // (mirrors product/service.ts) so one box finds a batch by any of them.
      ...(search
        ? {
            OR: [
              { batchNumber: containsInsensitive(search) },
              { product: { name: containsInsensitive(search) } },
              { product: { shortName: containsInsensitive(search) } },
              { product: { category: { name: containsInsensitive(search) } } },
              {
                product: {
                  category: { shortName: containsInsensitive(search) },
                },
              },
            ],
          }
        : {}),
      // Merge, don't overwrite: `activeWhere` may already carry a `product`
      // clause (sellable products only), and the owner check must survive it.
      AND: [{ product: { userId } }],
    };
    const batches = await prismaMain.batch.findMany({
      where,
      // The category comes along so the table can say *why* a batch is off
      // (its product or category being inactive).
      include: { product: { include: { category: true } } },
      skip,
      take,
      orderBy: { createdAt: "asc" },
    });
    const total = await prismaMain.batch.count({ where });

    return {
      batches,
      pagination: { page, limit, total },
    };
  },

  getByProductId: async (
    productId: string,
    userId: string,
    active?: boolean,
  ) => {
    const batches = await prismaMain.batch.findMany({
      where: {
        productId,
        ...activeWhere(active),
        AND: [{ product: { userId } }],
      },
      orderBy: { createdAt: "asc" },
    });

    return batches;
  },

  getById: async (batchId: string, userId: string) => {
    const batch = await prismaMain.batch.findFirst({
      where: { id: batchId, product: { userId } },
      include: { product: true },
    });
    if (!batch) throw new CustomError("Batch not found", 404);
    return batch;
  },

  create: async (data: T_BatchCreateInput, userId: string) => {
    const product = await prismaMain.product.findFirst({
      where: { id: data.productId, userId },
    });
    if (!product) throw new CustomError("Product not found", 404);

    for (let attempt = 0; attempt < 5; attempt++) {
      let batchNumber = data.batchNumber;

      if (!batchNumber) {
        const todayCount = await prismaMain.batch.count({
          where: {
            productId: data.productId,
            createdAt: { gte: startOfToday() },
          },
        });
        batchNumber = `${dateStamp()}-${String(todayCount + 1 + attempt).padStart(2, "0")}`;
      }

      try {
        const batch = await prismaMain.batch.create({
          data: {
            productId: data.productId,
            batchNumber,
            costPrice: data.costPrice,
            price: data.price,
            quantity: data.quantity,
            // Omitted -> the column default (active).
            active: data.active,
          },
        });
        return batch;
      } catch (error) {
        const isDuplicate =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002";
        if (!isDuplicate) throw error;

        if (data.batchNumber)
          throw new ValidationError({
            batchNumber: "Batch number already exists for this product",
          });
        // Auto number collided, try the next number
      }
    }

    throw new CustomError("Could not generate a batch number", 500);
  },

  update: async (batchId: string, data: T_BatchUpdateInput, userId: string) => {
    const batch = await prismaMain.batch.findFirst({
      where: { id: batchId, product: { userId } },
    });
    if (!batch) throw new CustomError("Batch not found", 404);

    if (data.batchNumber && data.batchNumber !== batch.batchNumber) {
      const duplicate = await prismaMain.batch.findFirst({
        where: { productId: batch.productId, batchNumber: data.batchNumber },
      });
      if (duplicate)
        throw new ValidationError({
          batchNumber: "Batch number already exists for this product",
        });
    }

    const updated = await prismaMain.batch.update({
      where: { id: batchId },
      data,
    });
    return updated;
  },

  // Switch a batch on/off. An inactive batch keeps its stock but is never
  // picked at billing.
  setStatus: async (batchId: string, userId: string, requested?: boolean) => {
    const batch = await prismaMain.batch.findFirst({
      where: { id: batchId, product: { userId } },
    });
    if (!batch) throw new CustomError("Batch not found", 404);

    return await prismaMain.batch.update({
      where: { id: batchId },
      data: { active: nextActive(batch.active, requested) },
    });
  },

  delete: async (batchId: string, userId: string) => {
    const batch = await prismaMain.batch.findFirst({
      where: { id: batchId, product: { userId } },
    });
    if (!batch) throw new CustomError("Batch not found", 404);

    try {
      return await prismaMain.batch.delete({ where: { id: batchId } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      )
        throw new CustomError(
          "This batch is used in bills and can't be deleted",
          400,
        );
      throw error;
    }
  },
};
