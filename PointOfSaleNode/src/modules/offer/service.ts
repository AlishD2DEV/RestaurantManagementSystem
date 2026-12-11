// offer/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { calculateSkipAndTake, containsInsensitive } from "@/utils/queryFilters";
import { T_OfferCreateInput, T_OfferUpdateInput } from "./validator";

const offerInclude = {
  products: { include: { product: { select: { id: true, name: true } } } },
} as const;

// An offer is live when it is active and today falls inside its optional
// start and end dates.
const isLive = (offer: {
  active: boolean;
  startDate: Date | null;
  endDate: Date | null;
}) => {
  if (!offer.active) return false;
  const now = new Date();
  if (offer.startDate && offer.startDate > now) return false;
  if (offer.endDate && offer.endDate < now) return false;
  return true;
};

const assertProductsBelongToUser = async (
  productIds: string[],
  userId: string,
) => {
  if (!productIds.length) return;

  const count = await prismaMain.product.count({
    where: { id: { in: productIds }, userId },
  });

  if (count !== new Set(productIds).size)
    throw new ValidationError({
      productIds: "One or more products not found or don't belong to this user",
    });
};

export const OfferService = {
  index: async (
    page: number,
    limit: number,
    search: string,
    userId: string,
  ) => {
    const { skip, take } = calculateSkipAndTake(page || 1, limit || 15);

    const offers = await prismaMain.offer.findMany({
      where: {
        userId,
        name: search ? containsInsensitive(search) : undefined,
      },
      include: offerInclude,
      skip,
      take,
      orderBy: { createdAt: "desc" },
    });

    const total = await prismaMain.offer.count({
      where: {
        userId,
        name: search ? containsInsensitive(search) : undefined,
      },
    });

    return {
      offers: offers.map((offer) => ({ ...offer, isLive: isLive(offer) })),
      pagination: { page, limit, total },
    };
  },

  getById: async (offerId: string, userId: string) => {
    const offer = await prismaMain.offer.findFirst({
      where: { id: offerId, userId },
      include: offerInclude,
    });
    if (!offer) throw new CustomError("Offer not found", 404);
    return { ...offer, isLive: isLive(offer) };
  },

  create: async (data: T_OfferCreateInput, userId: string) => {
    const productIds = data.productIds ?? [];

    await assertProductsBelongToUser(productIds, userId);

    const offer = await prismaMain.offer.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        discountType: data.discountType,
        discountValue: data.discountValue,
        categoryId: data.categoryId ?? null,
        active: data.active ?? true,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        userId,
        products: {
          create: productIds.map((productId) => ({ productId })),
        },
      },
      include: offerInclude,
    });

    return { ...offer, isLive: isLive(offer) };
  },

  update: async (
    offerId: string,
    data: T_OfferUpdateInput,
    userId: string,
  ) => {
    const existing = await prismaMain.offer.findFirst({
      where: { id: offerId, userId },
    });
    if (!existing) throw new CustomError("Offer not found", 404);

    const productIds = data.productIds ?? [];
    await assertProductsBelongToUser(productIds, userId);

    // The product links are replaced wholesale, so the old ones go first.
    await prismaMain.offerProduct.deleteMany({ where: { offerId } });

    const offer = await prismaMain.offer.update({
      where: { id: offerId },
      data: {
        name: data.name,
        description: data.description ?? null,
        discountType: data.discountType,
        discountValue: data.discountValue,
        categoryId: data.categoryId ?? null,
        active: data.active ?? true,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        products: {
          create: productIds.map((productId) => ({ productId })),
        },
      },
      include: offerInclude,
    });

    return { ...offer, isLive: isLive(offer) };
  },

  delete: async (offerId: string, userId: string) => {
    const offer = await prismaMain.offer.findFirst({
      where: { id: offerId, userId },
    });
    if (!offer) throw new CustomError("Offer not found", 404);

    return await prismaMain.offer.delete({ where: { id: offerId } });
  },

  /**
   * The offers that apply to the given products right now.
   *
   * The billing screen calls this to price the cart, and the product grid
   * calls it to show a struck-through price.
   */
  getApplicableOffers: async (productIds: string[], userId: string) => {
    const now = new Date();

    const offers = await prismaMain.offer.findMany({
      where: {
        userId,
        active: true,
        AND: [
          { OR: [{ startDate: null }, { startDate: { lte: now } }] },
          { OR: [{ endDate: null }, { endDate: { gte: now } }] },
        ],
        OR: [
          { products: { some: { productId: { in: productIds } } } },
          { category: { products: { some: { id: { in: productIds } } } } },
        ],
      },
      include: {
        products: { include: { product: { select: { id: true, name: true } } } },
        category: { select: { id: true, name: true } },
      },
    });

    return offers;
  },
};
