// staff/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { ACTIVE_ORDER_STATUSES } from "@/modules/order/validator";
import { T_StaffCreateInput } from "./validator";
import bcrypt from "bcryptjs";

const isUniqueError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

export const StaffService = {
  /// Waiters of this shop (created by this owner).
  index: async (scopeId: string) =>
    prismaMain.user.findMany({
      where: { ownerId: scopeId, role: "WAITER" },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            waiterOrders: { where: { status: { in: [...ACTIVE_ORDER_STATUSES] } } },
          },
        },
      },
      orderBy: { username: "asc" },
    }),

  create: async (data: T_StaffCreateInput, scopeId: string) => {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    try {
      const waiter = await prismaMain.user.create({
        data: {
          username: data.username,
          email: data.email,
          password: hashedPassword,
          role: "WAITER",
          ownerId: scopeId,
        },
        select: { id: true, username: true, email: true, role: true, createdAt: true },
      });
      return waiter;
    } catch (error) {
      if (isUniqueError(error)) {
        // P2002 on email: register keeps them non-unique, so this is the
        // username uniqueness guard in practice.
        throw new ValidationError({
          username: "Username or email is already taken",
        });
      }
      throw error;
    }
  },

  delete: async (staffId: string, scopeId: string) => {
    const waiter = await prismaMain.user.findFirst({
      where: { id: staffId, ownerId: scopeId, role: "WAITER" },
      select: { id: true },
    });
    if (!waiter) throw new CustomError("Staff member not found", 404);

    // Active orders keep the waiter attributed (FK is SetNull on delete), but
    // removing someone mid-shift would silently drop them from the floor.
    const activeOrders = await prismaMain.order.count({
      where: { waiterId: staffId, status: { in: [...ACTIVE_ORDER_STATUSES] } },
    });
    if (activeOrders > 0)
      throw new ValidationError({
        staff: "This waiter still has active orders",
      });

    return prismaMain.user.delete({ where: { id: staffId } });
  },
};
