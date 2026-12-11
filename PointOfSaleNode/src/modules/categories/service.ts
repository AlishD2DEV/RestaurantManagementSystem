import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { T_CategoryCreateInput } from "./validator";
import {
  calculateSkipAndTake,
  containsInsensitive,
} from "@/utils/queryFilters";
import { nextActive } from "@/utils/activeStatus";

const assertUnique = async (
  userId: string,
  data: T_CategoryCreateInput,
  excludeId?: string,
) => {
  const clash = await prismaMain.category.findFirst({
    where: {
      userId,
      ...(excludeId && { id: { not: excludeId } }),
      OR: [{ name: data.name }, { shortName: data.shortName }],
    },
  });
  if (!clash) return;

  const fields: Record<string, string> = {};
  if (clash.name === data.name)
    fields.name = "Category with the same name already exists";
  if (clash.shortName === data.shortName)
    fields.shortName = "Category with the same short name already exists";
  throw new ValidationError(fields);
};

const isUniqueError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

export const CategoryService = {
  index: async (
    page: number,
    limit: number,
    search: string,
    userId: string,
    active?: boolean,
  ) => {
    const { skip, take } = calculateSkipAndTake(page || 1, limit || 15);
    const where = {
      userId,
      name: search ? containsInsensitive(search) : undefined,
      // Only filter when the caller asks (billing passes active=true).
      active,
    };
    const categories = await prismaMain.category.findMany({
      where,
      skip,
      take,
      orderBy: { name: "asc" },
    });
    const total = await prismaMain.category.count({ where });

    return { categories, pagination: { page, limit, total } };
  },

  create: async (data: T_CategoryCreateInput, userId: string) => {
    await assertUnique(userId, data);
    try {
      return await prismaMain.category.create({
        data: {
          name: data.name,
          shortName: data.shortName,
          userId,
          // Omitted -> the column default (active).
          active: data.active,
        },
      });
    } catch (error) {
      if (isUniqueError(error))
        throw new ValidationError({
          name: "Category with the same name or short name already exists",
        });
      throw error;
    }
  },

  getById: async (id: string, userId: string) => {
    const category = await prismaMain.category.findFirst({
      where: { id, userId },
    });
    if (!category) throw new CustomError("Category not found", 404);
    return category;
  },

  update: async (id: string, data: T_CategoryCreateInput, userId: string) => {
    const existing = await prismaMain.category.findFirst({
      where: { id, userId },
    });
    if (!existing) throw new CustomError("Category not found", 404);

    await assertUnique(userId, data, id);
    try {
      return await prismaMain.category.update({
        where: { id },
        data: {
          name: data.name,
          shortName: data.shortName,
          ...(data.active !== undefined && { active: data.active }),
        },
      });
    } catch (error) {
      if (isUniqueError(error))
        throw new ValidationError({
          name: "Category with the same name or short name already exists",
        });
      throw error;
    }
  },

  // Switch a category on/off. Its products and batches are left untouched;
  // they just stop being sellable while the category is inactive.
  setStatus: async (id: string, userId: string, requested?: boolean) => {
    const category = await prismaMain.category.findFirst({
      where: { id, userId },
    });
    if (!category) throw new CustomError("Category not found", 404);

    return await prismaMain.category.update({
      where: { id },
      data: { active: nextActive(category.active, requested) },
    });
  },

  delete: async (id: string, userId: string) => {
    const category = await prismaMain.category.findFirst({
      where: { id, userId },
    });
    if (!category) throw new CustomError("Category not found", 404);

    // Product.categoryId is ON DELETE CASCADE, so deleting a category would
    // silently wipe its products. Refuse instead and tell the user why.
    const productCount = await prismaMain.product.count({
      where: { categoryId: id },
    });
    if (productCount > 0)
      throw new CustomError(
        `This category has ${productCount} product${productCount === 1 ? "" : "s"} and can't be deleted. Move or delete them first.`,
        400,
      );

    try {
      return await prismaMain.category.delete({ where: { id } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      )
        throw new CustomError(
          "This category is still referenced by other records and can't be deleted",
          400,
        );
      throw error;
    }
  },

  getByName: async (name: string, userId: string) =>
    prismaMain.category.findFirst({ where: { name, userId } }),

  getByShortName: async (shortName: string, userId: string) =>
    prismaMain.category.findFirst({ where: { shortName, userId } }),
};
