// table/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { ACTIVE_ORDER_STATUSES } from "@/modules/order/validator";
import { T_TableCreateInput, T_TableUpdateInput } from "./validator";

const activeOrderInclude = {
  waiter: { select: { id: true, username: true } },
  _count: { select: { items: true } },
} satisfies Prisma.OrderInclude;

const isUniqueError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

const findActiveOrder = (tableId: string) =>
  prismaMain.order.findFirst({
    where: { tableId, status: { in: [...ACTIVE_ORDER_STATUSES] } },
    include: activeOrderInclude,
    orderBy: { orderedAt: "desc" },
  });

export const TableService = {
  /// Every table of the shop with its live order attached, so the cards can
  /// show status + elapsed time without a second request.
  index: async (scopeId: string, search: string) => {
    const tables = await prismaMain.diningTable.findMany({
      where: {
        userId: scopeId,
        ...(search
          ? { number: { equals: Number(search) || -1 } }
          : {}),
      },
      include: {
        orders: {
          where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
          include: activeOrderInclude,
          orderBy: { orderedAt: "desc" },
          take: 1,
        },
      },
      orderBy: { number: "asc" },
    });

    return tables.map((table) => ({
      id: table.id,
      number: table.number,
      capacity: table.capacity,
      status: table.status,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
      activeOrder: table.orders[0] ?? null,
    }));
  },

  getById: async (tableId: string, scopeId: string) => {
    const table = await prismaMain.diningTable.findFirst({
      where: { id: tableId, userId: scopeId },
      include: {
        orders: {
          where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
          include: activeOrderInclude,
          orderBy: { orderedAt: "desc" },
          take: 1,
        },
      },
    });
    if (!table) throw new CustomError("Table not found", 404);
    const { orders, ...rest } = table;
    return { ...rest, activeOrder: orders[0] ?? null };
  },

  create: async (data: T_TableCreateInput, scopeId: string) => {
    try {
      return await prismaMain.diningTable.create({
        data: {
          number: data.number,
          capacity: data.capacity ?? 4,
          userId: scopeId,
        },
      });
    } catch (error) {
      if (isUniqueError(error))
        throw new ValidationError({
          number: `Table ${data.number} already exists`,
        });
      throw error;
    }
  },

  update: async (
    tableId: string,
    data: T_TableUpdateInput,
    scopeId: string,
  ) => {
    const table = await prismaMain.diningTable.findFirst({
      where: { id: tableId, userId: scopeId },
    });
    if (!table) throw new CustomError("Table not found", 404);

    if (data.status && (await findActiveOrder(tableId))) {
      throw new ValidationError({
        status: "Table has an active order; close or cancel it first",
      });
    }

    try {
      return await prismaMain.diningTable.update({
        where: { id: tableId },
        data: {
          ...(data.number !== undefined ? { number: data.number } : {}),
          ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
        },
      });
    } catch (error) {
      if (isUniqueError(error))
        throw new ValidationError({
          number: `Table ${data.number} already exists`,
        });
      throw error;
    }
  },

  delete: async (tableId: string, scopeId: string) => {
    const table = await prismaMain.diningTable.findFirst({
      where: { id: tableId, userId: scopeId },
    });
    if (!table) throw new CustomError("Table not found", 404);

    if (await findActiveOrder(tableId))
      throw new ValidationError({
        table: "Table has an active order; close or cancel it first",
      });

    // Orders keep a required link to their table (history must stay
    // attributable), so a table with any order history cannot be deleted.
    const orderCount = await prismaMain.order.count({
      where: { tableId },
    });
    if (orderCount > 0)
      throw new ValidationError({
        table: "Table has order history and cannot be deleted",
      });

    // Paid bills keep a SetNull link, so history survives the delete.
    return prismaMain.diningTable.delete({ where: { id: tableId } });
  },
};
