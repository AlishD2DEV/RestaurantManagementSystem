// order/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { calculateSkipAndTake } from "@/utils/queryFilters";
import {
  buildBillItems,
  calcFinalAmount,
  round2,
  takeStock,
  returnStock,
} from "@/modules/bill/service";
import {
  ACTIVE_ORDER_STATUSES,
  T_OrderCreateInput,
  T_OrderItemsInput,
  T_OrderPayInput,
  T_OrderStatusInput,
} from "./validator";

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true, shortName: true, icon: true, image: true } },
      batch: { select: { id: true, batchNumber: true } },
    },
  },
  table: { select: { id: true, number: true, capacity: true, status: true } },
  waiter: { select: { id: true, username: true } },
  user: { select: { id: true, username: true } },
  bill: {
    select: {
      id: true,
      billNumber: true,
      finalBillAmount: true,
      paidAt: true,
    },
  },
} satisfies Prisma.OrderInclude;

const isUniqueError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

/// Statuses that still hold the table and can be edited.
const OPEN_STATUSES = ["OPEN", "IN_PROGRESS"];

const STATUS_FLOW: Record<string, string[]> = {
  OPEN: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["SERVED", "CANCELLED"],
  SERVED: ["CLOSED"],
  CLOSED: [],
  CANCELLED: [],
};

/// Timestamp stamped when a status is entered.
const STATUS_TIME: Record<string, "startedAt" | "servedAt" | "closedAt"> = {
  IN_PROGRESS: "startedAt",
  SERVED: "servedAt",
  CLOSED: "closedAt",
};

const assertTransition = (from: string, to: string) => {
  if (!STATUS_FLOW[from]?.includes(to))
    throw new ValidationError({
      status: `Cannot move an order from ${from} to ${to}`,
    });
};

const getActiveOrder = async (orderId: string, scopeId: string) => {
  const order = await prismaMain.order.findFirst({
    where: { id: orderId, userId: scopeId },
    include: orderInclude,
  });
  if (!order) throw new CustomError("Order not found", 404);
  return order;
};

export const OrderService = {
  create: async (
    data: T_OrderCreateInput,
    scopeId: string,
    actorId: string,
  ) => {
    const table = await prismaMain.diningTable.findFirst({
      where: { id: data.tableId, userId: scopeId },
    });
    if (!table) throw new CustomError("Table not found", 404);

    const active = await prismaMain.order.findFirst({
      where: { tableId: table.id, status: { in: [...ACTIVE_ORDER_STATUSES] } },
      select: { id: true },
    });
    if (active)
      throw new ValidationError({
        tableId: `Table ${table.number} already has an active order`,
      });

    // Price with the exact same rules as a counter bill (product + offer
    // discounts), and fail early on insufficient stock.
    const { items, total } = await buildBillItems(data.products, scopeId);

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await prismaMain.$transaction(async (tx) => {
          await takeStock(tx, items);

          // orderNumber is globally unique, so read ALL orders.
          const last = await tx.order.findFirst({
            orderBy: { orderNumber: "desc" },
            select: { orderNumber: true },
          });

          const order = await tx.order.create({
            data: {
              orderNumber: (last?.orderNumber ?? 0) + 1,
              tableId: table.id,
              userId: scopeId,
              waiterId: data.waiterId ?? actorId,
              notes: data.notes,
              total,
              items: { createMany: { data: items } },
            },
            include: orderInclude,
          });

          await tx.diningTable.update({
            where: { id: table.id },
            data: { status: "OCCUPIED" },
          });

          return order;
        });
      } catch (error) {
        // Another order took this number first; the transaction rolled back
        // (including stock), so retry with a fresh read.
        if (isUniqueError(error)) continue;
        throw error;
      }
    }

    throw new CustomError(
      "Could not generate order number, please try again",
      500,
    );
  },

  index: async (
    scopeId: string,
    pageNumber: number,
    limitNumber: number,
    filters: { status?: string; tableId?: string; waiterId?: string; active?: boolean },
  ) => {
    const { skip, take } = calculateSkipAndTake(pageNumber, limitNumber);
    const where: Prisma.OrderWhereInput = {
      userId: scopeId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.active ? { status: { in: [...ACTIVE_ORDER_STATUSES] } } : {}),
      ...(filters.tableId ? { tableId: filters.tableId } : {}),
      ...(filters.waiterId ? { waiterId: filters.waiterId } : {}),
    };

    const [orders, total] = await Promise.all([
      prismaMain.order.findMany({
        where,
        include: orderInclude,
        skip,
        take,
        orderBy: { orderedAt: "desc" },
      }),
      prismaMain.order.count({ where }),
    ]);

    return {
      orders,
      pagination: { page: pageNumber, limit: limitNumber, total },
    };
  },

  getById: async (orderId: string, scopeId: string) =>
    getActiveOrder(orderId, scopeId),

  /// The live order of a table (null when the table is free). The table cards
  /// and the order screen both start from this.
  getTableOrder: async (tableId: string, scopeId: string) => {
    const table = await prismaMain.diningTable.findFirst({
      where: { id: tableId, userId: scopeId },
      select: { id: true, number: true },
    });
    if (!table) throw new CustomError("Table not found", 404);

    const order = await prismaMain.order.findFirst({
      where: { tableId, status: { in: [...ACTIVE_ORDER_STATUSES] } },
      include: orderInclude,
      orderBy: { orderedAt: "desc" },
    });
    return { table, order };
  },

  addItems: async (
    orderId: string,
    data: T_OrderItemsInput,
    scopeId: string,
  ) => {
    const order = await getActiveOrder(orderId, scopeId);
    if (!OPEN_STATUSES.includes(order.status))
      throw new ValidationError({
        status: `Items can only be added while the order is open (current: ${order.status})`,
      });

    const { items, total } = await buildBillItems(data.products, scopeId);

    return await prismaMain.$transaction(async (tx) => {
      await takeStock(tx, items);
      await tx.orderItem.createMany({
        data: items.map((item) => ({ ...item, orderId: order.id })),
      });
      const newTotal = round2(order.total + total);
      return await tx.order.update({
        where: { id: order.id },
        data: { total: newTotal },
        include: orderInclude,
      });
    });
  },

  updateStatus: async (
    orderId: string,
    data: T_OrderStatusInput,
    scopeId: string,
  ) => {
    const order = await getActiveOrder(orderId, scopeId);
    if (order.paidAt)
      throw new ValidationError({ status: "A paid order cannot change status" });
    assertTransition(order.status, data.status);

    const timeField = STATUS_TIME[data.status];

    if (data.status === "CANCELLED") {
      return await prismaMain.$transaction(async (tx) => {
        // Stock went out when the items were added; give it back.
        await returnStock(
          tx,
          order.items.map((item) => ({
            batchId: item.batchId,
            quantity: item.quantity,
          })),
        );
        const cancelled = await tx.order.update({
          where: { id: order.id },
          data: { status: "CANCELLED" },
          include: orderInclude,
        });
        // Free the table (no other active order can exist on it).
        await tx.diningTable.update({
          where: { id: order.tableId },
          data: { status: "AVAILABLE" },
        });
        return cancelled;
      });
    }

    return await prismaMain.order.update({
      where: { id: order.id },
      data: {
        status: data.status,
        ...(timeField ? { [timeField]: new Date() } : {}),
      },
      include: orderInclude,
    });
  },

  /// Settle an order: create the Bill from the order's items (stock was
  /// already taken when the items were added), stamp paidAt, free the table.
  pay: async (orderId: string, data: T_OrderPayInput, scopeId: string) => {
    const order = await getActiveOrder(orderId, scopeId);
    if (order.paidAt)
      throw new ValidationError({ status: "Order is already paid" });
    if (order.status === "CANCELLED")
      throw new ValidationError({ status: "A cancelled order cannot be paid" });
    if (order.items.length === 0)
      throw new ValidationError({ items: "Order has no items to pay for" });

    const finalBillAmount = calcFinalAmount(
      order.total,
      data.discountType,
      data.discount,
    );

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await prismaMain.$transaction(async (tx) => {
          const last = await tx.bill.findFirst({
            orderBy: { billNumber: "desc" },
            select: { billNumber: true },
          });

          const bill = await tx.bill.create({
            data: {
              billNumber: (last?.billNumber ?? 0) + 1,
              userId: scopeId,
              tableId: order.tableId,
              orderId: order.id,
              waiterId: order.waiterId,
              total: order.total,
              discountType: data.discountType,
              discount: data.discount,
              finalBillAmount,
              billItems: {
                createMany: {
                  data: order.items.map((item) => ({
                    productId: item.productId,
                    batchId: item.batchId,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    total: item.total,
                  })),
                },
              },
            },
            include: {
              billItems: {
                include: {
                  product: { include: { category: true } },
                  batch: true,
                },
              },
              user: { select: { id: true, username: true, email: true } },
            },
          });

          const now = new Date();
          await tx.order.update({
            where: { id: order.id },
            data: {
              status: "CLOSED",
              paidAt: now,
              closedAt: order.closedAt ?? now,
            },
          });

          await tx.diningTable.update({
            where: { id: order.tableId },
            data: { status: "AVAILABLE" },
          });

          return bill;
        });
      } catch (error) {
        if (isUniqueError(error)) continue;
        throw error;
      }
    }

    throw new CustomError(
      "Could not generate bill number, please try again",
      500,
    );
  },
};
