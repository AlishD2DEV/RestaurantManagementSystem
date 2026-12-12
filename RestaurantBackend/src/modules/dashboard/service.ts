// dashboard/service.ts
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { round2 } from "@/utils/discounts";
import { LOW_STOCK_THRESHOLD } from "@/constants/constant";
import { calculateSkipAndTake } from "@/utils/queryFilters";
import { resolveSellingPrice } from "@/utils/pricing";
import { sellableProduct } from "@/utils/activeStatus";
/**
 * The numbers behind the dashboard.
 *
 * Everything here is scoped to one user, and everything is computed from
 * the bills — the source of truth for what was actually sold.
 */

const startOfDay = (d: Date) => {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const endOfDay = (d: Date) => {
  const copy = new Date(d);
  copy.setHours(23, 59, 59, 999);
  return copy;
};

const addDays = (d: Date, days: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Local calendar day as YYYY-MM-DD (never goes through UTC, so no off-by-one). */
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** An inclusive window: `from` is 00:00:00.000 of the first day, `to` is 23:59:59.999 of the last. */
export type T_DateWindow = { from: Date; to: Date };

const MAX_WINDOW_DAYS = 366 * 5;

const parseLocalDay = (raw: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [y, m, d] = raw.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  // Reject things like 2026-02-31 that JS would silently roll over.
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  )
    return null;
  return date;
};

/**
 * Reads ?from=YYYY-MM-DD&to=YYYY-MM-DD from the query string.
 * Returns undefined when neither is given (= all time / the default window).
 * Throws a message string the controller turns into a 400.
 */
export const parseDateWindow = (
  rawFrom: unknown,
  rawTo: unknown,
): T_DateWindow | undefined => {
  const f = typeof rawFrom === "string" ? rawFrom.trim() : "";
  const t = typeof rawTo === "string" ? rawTo.trim() : "";
  if (!f && !t) return undefined;
  if (!f || !t)
    throw new Error("Both 'from' and 'to' are required (YYYY-MM-DD)");

  const from = parseLocalDay(f);
  const to = parseLocalDay(t);
  if (!from || !to)
    throw new Error("Dates must be valid and formatted as YYYY-MM-DD");

  const [first, last] = from <= to ? [from, to] : [to, from];
  const days = Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1;
  if (days > MAX_WINDOW_DAYS) throw new Error("Date range is too large");

  return { from: startOfDay(first), to: endOfDay(last) };
};

/** The revenue and bill count of one day. */
export type T_DailyPoint = {
  date: string;
  revenue: number;
  bills: number;
};

const billWhere = (userId: string, from?: Date, to?: Date) =>
  ({
    userId,
    ...(from && to && { createdAt: { gte: from, lte: to } }),
  }) satisfies Prisma.BillWhereInput;

export const DashboardService = {
  /**
   * The headline numbers: today's takings, this month's takings and the
   * totals for all time.
   */

  getSummary: async (userId: string) => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [today, month, allTime] = await Promise.all([
      prismaMain.bill.aggregate({
        where: billWhere(userId, todayStart, todayEnd),
        _sum: { finalBillAmount: true },
        _count: true,
      }),
      prismaMain.bill.aggregate({
        where: billWhere(userId, monthStart, todayEnd),
        _sum: { finalBillAmount: true },
        _count: true,
      }),
      prismaMain.bill.aggregate({
        where: billWhere(userId),
        _sum: { finalBillAmount: true },
        _count: true,
      }),
    ]);

    // Yesterday, for the day-on-day comparison.
    const yesterday = await prismaMain.bill.aggregate({
      where: billWhere(
        userId,
        startOfDay(addDays(now, -1)),
        endOfDay(addDays(now, -1)),
      ),
      _sum: { finalBillAmount: true },
      _count: true,
    });

    const todayRevenue = today._sum.finalBillAmount ?? 0;
    const yesterdayRevenue = yesterday._sum.finalBillAmount ?? 0;

    return {
      today: {
        revenue: round2(todayRevenue),
        bills: today._count,
      },
      yesterday: {
        revenue: round2(yesterdayRevenue),
        bills: yesterday._count,
      },
      thisMonth: {
        revenue: round2(month._sum.finalBillAmount ?? 0),
        bills: month._count,
      },
      allTime: {
        revenue: round2(allTime._sum.finalBillAmount ?? 0),
        bills: allTime._count,
        avgBillValue: round2(
          (allTime._sum.finalBillAmount ?? 0) / (allTime._count || 1),
        ),
      },
      // How today compares with yesterday, as a percentage.
      changeVsYesterday:
        yesterdayRevenue > 0
          ? round2(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
          : null,
    };
  },

  /**
   * Revenue over time.
   *
   * The range decides the bucket size: "day" gives one point per day,
   * "week" one per week, "month" one per month.
   */
  getRevenueTrend: async (
    userId: string,
    range: "day" | "week" | "month" = "day",
    window?: T_DateWindow,
  ) => {
    const now = new Date();

    // A picked window wins; otherwise fall back to the last 30 / 84 / 365 days.
    let from: Date;
    let to: Date;
    let days: number;
    if (window) {
      from = startOfDay(window.from);
      to = endOfDay(window.to);
      days =
        Math.round(
          (startOfDay(window.to).getTime() - from.getTime()) / DAY_MS,
        ) + 1;
    } else {
      days = range === "day" ? 30 : range === "week" ? 84 : 365;
      from = startOfDay(addDays(startOfDay(now), -(days - 1)));
      to = endOfDay(now);
    }

    const bills = await prismaMain.bill.findMany({
      where: billWhere(userId, from, to),
      select: { createdAt: true, finalBillAmount: true },
      orderBy: { createdAt: "asc" },
    });

    // One bucket per day, then folded into weeks or months.
    const buckets = new Map<string, T_DailyPoint>();

    for (let i = 0; i < days; i++) {
      const day = addDays(from, i);
      const key = dayKey(day);
      buckets.set(key, { date: key, revenue: 0, bills: 0 });
    }

    for (const bill of bills) {
      const bucket = buckets.get(dayKey(bill.createdAt));
      if (!bucket) continue;
      bucket.revenue += bill.finalBillAmount;
      bucket.bills += 1;
    }

    const daily = [...buckets.values()].map((point) => ({
      ...point,
      revenue: round2(point.revenue),
    }));

    if (range === "day") return daily;

    // Fold the daily points into weeks or months.
    const grouped = new Map<string, T_DailyPoint>();

    for (const point of daily) {
      const date = new Date(`${point.date}T00:00:00`);
      let key: string;

      if (range === "week") {
        // Weeks start on Monday.
        const day = (date.getDay() + 6) % 7;
        const monday = addDays(date, -day);
        key = dayKey(monday); // not toISOString(): that is UTC and shifts the day in UTC+ zones
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      }

      const bucket = grouped.get(key) ?? { date: key, revenue: 0, bills: 0 };
      bucket.revenue += point.revenue;
      bucket.bills += point.bills;
      grouped.set(key, bucket);
    }

    return [...grouped.values()].map((point) => ({
      ...point,
      revenue: round2(point.revenue),
    }));
  },

  /**
   * Revenue split per category.
   *
   * A bill can hold lines from several categories, so each line's share of
   * the bill is counted against its own category.
   */
  getSalesByCategory: async (userId: string, window?: T_DateWindow) => {
    const items = await prismaMain.billItem.findMany({
      where: { bill: billWhere(userId, window?.from, window?.to) },
      select: {
        total: true,
        product: {
          select: { category: { select: { id: true, name: true } } },
        },
      },
    });

    const byCategory = new Map<
      string,
      { id: string; name: string; revenue: number; units: number }
    >();

    for (const item of items) {
      const category = item.product.category;
      if (!category) continue;

      const bucket = byCategory.get(category.id) ?? {
        id: category.id,
        name: category.name,
        revenue: 0,
        units: 0,
      };
      bucket.revenue += item.total;
      byCategory.set(category.id, bucket);
    }

    const rows = [...byCategory.values()]
      .map((row) => ({ ...row, revenue: round2(row.revenue) }))
      .sort((a, b) => b.revenue - a.revenue);

    const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);

    return rows.map((row) => ({
      ...row,
      share: totalRevenue > 0 ? round2((row.revenue / totalRevenue) * 100) : 0,
    }));
  },

  /**
   * Gross profit and margin.
   *
   * The cost price lives on the batch a sale was drawn from, so profit is
   * only known for the lines that still name their batch.
   */
  getProfitAndMargin: async (userId: string, window?: T_DateWindow) => {
    const items = await prismaMain.billItem.findMany({
      where: { bill: billWhere(userId, window?.from, window?.to) },
      select: {
        quantity: true,
        total: true,
        batch: { select: { costPrice: true } },
      },
    });

    let revenue = 0;
    let cost = 0;

    for (const item of items) {
      revenue += item.total;
      cost += item.batch.costPrice * item.quantity;
    }

    const profit = revenue - cost;

    return {
      revenue: round2(revenue),
      cost: round2(cost),
      profit: round2(profit),
      margin: revenue > 0 ? round2((profit / revenue) * 100) : 0,
    };
  },

  /**
   * Bill count per hour of the day, so the peak selling hours stand out.
   */
  getSalesByHour: async (userId: string, window?: T_DateWindow) => {
    const bills = await prismaMain.bill.findMany({
      where: billWhere(userId, window?.from, window?.to),
      select: { createdAt: true, finalBillAmount: true },
    });

    const hours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      bills: 0,
      revenue: 0,
    }));

    for (const bill of bills) {
      const bucket = hours[bill.createdAt.getHours()];
      bucket.bills += 1;
      bucket.revenue += bill.finalBillAmount;
    }

    return hours.map((bucket) => ({
      ...bucket,
      revenue: round2(bucket.revenue),
    }));
  },

  /**
   * The seasonal picture: which products sell best in which month.
   *
   * A product is seasonal when its sales are concentrated in a few
   * months — the months it is sold in most are its "season".
   */
  getSeasonalProducts: async (userId: string) => {
    const items = await prismaMain.billItem.findMany({
      where: { bill: { userId } },
      select: {
        quantity: true,
        total: true,
        bill: { select: { createdAt: true } },
        product: { select: { id: true, name: true, shortName: true } },
      },
    });

    // Units sold per product per month of the year.
    const byProduct = new Map<
      string,
      {
        id: string;
        name: string;
        shortName: string;
        months: number[];
        revenue: number;
      }
    >();

    for (const item of items) {
      const month = item.bill.createdAt.getMonth();
      const entry = byProduct.get(item.product.id) ?? {
        id: item.product.id,
        name: item.product.name,
        shortName: item.product.shortName,
        months: Array(12).fill(0) as number[],
        revenue: 0,
      };

      entry.months[month] += item.quantity;
      entry.revenue += item.total;
      byProduct.set(item.product.id, entry);
    }

    return [...byProduct.values()]
      .map((entry) => {
        const total = entry.months.reduce((sum, count) => sum + count, 0);
        const peakMonth = entry.months.indexOf(Math.max(...entry.months));

        // A product is seasonal when most of its sales fall in one month.
        const peakShare = total > 0 ? Math.max(...entry.months) / total : 0;

        return {
          id: entry.id,
          name: entry.name,
          shortName: entry.shortName,
          totalUnitsSold: total,
          revenue: round2(entry.revenue),
          peakMonth,
          peakMonthUnits: entry.months[peakMonth],
          peakShare: round2(peakShare * 100),
          monthlyUnits: entry.months,
          isSeasonal: peakShare >= 0.6 && total > 0,
        };
      })
      .sort((a, b) => b.totalUnitsSold - a.totalUnitsSold);
  },

  /**
   * Which tables earn the most and how quickly they turn over.
   *
   * Revenue comes from bills; service/turn time comes from the order
   * lifecycle stamps. Tables without a recorded bill still appear under
   * "Counter / walk-in" so the totals always add up.
   */
  getTablePerformance: async (userId: string, window?: T_DateWindow) => {
    const [bills, orders] = await Promise.all([
      prismaMain.bill.findMany({
        where: billWhere(userId, window?.from, window?.to),
        select: {
          finalBillAmount: true,
          tableId: true,
          table: { select: { number: true, capacity: true } },
        },
      }),
      prismaMain.order.findMany({
        where: {
          userId,
          ...(window && {
            orderedAt: { gte: window.from, lte: window.to },
          }),
        },
        select: {
          tableId: true,
          orderedAt: true,
          servedAt: true,
          paidAt: true,
          status: true,
          table: { select: { number: true, capacity: true } },
        },
      }),
    ]);

    type T_Row = {
      tableId: string | null;
      tableNumber: number | null;
      capacity: number | null;
      revenue: number;
      bills: number;
      orders: number;
      servedOrders: number;
      serviceTimes: number[];
      turnTimes: number[];
    };

    const rows = new Map<string, T_Row>();
    const keyOf = (tableId: string | null) => tableId ?? "counter";
    const rowOf = (
      tableId: string | null,
      table?: { number: number; capacity: number } | null,
    ) => {
      let row = rows.get(keyOf(tableId));
      if (!row) {
        row = {
          tableId,
          tableNumber: table?.number ?? null,
          capacity: table?.capacity ?? null,
          revenue: 0,
          bills: 0,
          orders: 0,
          servedOrders: 0,
          serviceTimes: [],
          turnTimes: [],
        };
        rows.set(keyOf(tableId), row);
      }
      return row;
    };

    for (const bill of bills) {
      const row = rowOf(bill.tableId, bill.table);
      row.revenue += bill.finalBillAmount;
      row.bills += 1;
    }

    for (const order of orders) {
      const row = rowOf(order.tableId, order.table);
      row.orders += 1;
      if (order.servedAt) {
        row.servedOrders += 1;
        row.serviceTimes.push(
          order.servedAt.getTime() - order.orderedAt.getTime(),
        );
      }
      if (order.paidAt) {
        row.turnTimes.push(order.paidAt.getTime() - order.orderedAt.getTime());
      }
    }

    const avgMinutes = (times: number[]) =>
      times.length
        ? Math.round(times.reduce((sum, value) => sum + value, 0) / times.length / 6000) / 10
        : null;

    const tables = [...rows.values()]
      .map((row) => ({
        table: row.tableId ? `Table ${row.tableNumber ?? "?"}` : "Counter / walk-in",
        tableNumber: row.tableNumber,
        capacity: row.capacity,
        revenue: round2(row.revenue),
        bills: row.bills,
        avgBillValue: row.bills ? round2(row.revenue / row.bills) : 0,
        orders: row.orders,
        servedOrders: row.servedOrders,
        avgServiceMinutes: avgMinutes(row.serviceTimes),
        avgTurnMinutes: avgMinutes(row.turnTimes),
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const topTable = tables.find((table) => table.tableNumber !== null) ?? null;

    return {
      window: window ? { from: window.from, to: window.to } : "last 30 days",
      topTable,
      tables,
    };
  },

  /**
   * Revenue, items served and service speed per waiter — the data behind
   * "who is our best waiter?".
   */
  getWaiterPerformance: async (userId: string, window?: T_DateWindow) => {
    const [bills, orders] = await Promise.all([
      prismaMain.bill.findMany({
        where: billWhere(userId, window?.from, window?.to),
        select: {
          finalBillAmount: true,
          waiterId: true,
          waiter: { select: { id: true, username: true } },
          billItems: { select: { quantity: true } },
        },
      }),
      prismaMain.order.findMany({
        where: {
          userId,
          ...(window && {
            orderedAt: { gte: window.from, lte: window.to },
          }),
        },
        select: {
          status: true,
          orderedAt: true,
          servedAt: true,
          paidAt: true,
          waiterId: true,
          waiter: { select: { id: true, username: true } },
        },
      }),
    ]);

    type T_Row = {
      id: string | null;
      username: string;
      revenue: number;
      bills: number;
      itemsSold: number;
      orders: number;
      servedOrders: number;
      activeOrders: number;
      serviceTimes: number[];
      turnTimes: number[];
    };

    const rows = new Map<string, T_Row>();
    const keyOf = (id: string | null) => id ?? "unassigned";
    const rowOf = (
      id: string | null,
      person?: { id: string; username: string } | null,
    ) => {
      let row = rows.get(keyOf(id));
      if (!row) {
        row = {
          id,
          username: person?.username ?? "Unassigned",
          revenue: 0,
          bills: 0,
          itemsSold: 0,
          orders: 0,
          servedOrders: 0,
          activeOrders: 0,
          serviceTimes: [],
          turnTimes: [],
        };
        rows.set(keyOf(id), row);
      }
      return row;
    };

    for (const bill of bills) {
      const row = rowOf(bill.waiterId, bill.waiter);
      row.revenue += bill.finalBillAmount;
      row.bills += 1;
      row.itemsSold += bill.billItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
    }

    for (const order of orders) {
      const row = rowOf(order.waiterId, order.waiter);
      row.orders += 1;
      if (["OPEN", "IN_PROGRESS", "SERVED"].includes(order.status)) {
        row.activeOrders += 1;
      }
      if (order.servedAt) {
        row.servedOrders += 1;
        row.serviceTimes.push(
          order.servedAt.getTime() - order.orderedAt.getTime(),
        );
      }
      if (order.paidAt) {
        row.turnTimes.push(order.paidAt.getTime() - order.orderedAt.getTime());
      }
    }

    const avgMinutes = (times: number[]) =>
      times.length
        ? Math.round(times.reduce((sum, value) => sum + value, 0) / times.length / 6000) / 10
        : null;

    const waiters = [...rows.values()]
      .map((row) => ({
        id: row.id,
        username: row.username,
        revenue: round2(row.revenue),
        bills: row.bills,
        avgBillValue: row.bills ? round2(row.revenue / row.bills) : 0,
        itemsSold: row.itemsSold,
        orders: row.orders,
        servedOrders: row.servedOrders,
        activeOrders: row.activeOrders,
        avgServiceMinutes: avgMinutes(row.serviceTimes),
        avgTurnMinutes: avgMinutes(row.turnTimes),
      }))
      .sort(
        (a, b) =>
          b.revenue - a.revenue ||
          b.servedOrders - a.servedOrders ||
          b.itemsSold - a.itemsSold,
      );

    return {
      window: window ? { from: window.from, to: window.to } : "last 30 days",
      // Counter bills with no waiter stay in the list for the totals, but
      // "top waiter" must be a real person.
      topWaiter: waiters.find((waiter) => waiter.id !== null) ?? null,
      waiters,
    };
  },

  /**
   * Item demand split into dayparts. Answers "what sells in the afternoon?"
   * versus "what sells in the evening?" from real bill lines.
   */
  getItemDaypartPerformance: async (
    userId: string,
    window?: T_DateWindow,
    limit = 10,
  ) => {
    const items = await prismaMain.billItem.findMany({
      where: { bill: billWhere(userId, window?.from, window?.to) },
      select: {
        quantity: true,
        total: true,
        bill: { select: { createdAt: true } },
        product: {
          select: {
            id: true,
            name: true,
            shortName: true,
            category: { select: { name: true } },
          },
        },
      },
    });

    const parts = [
      { id: "morning", label: "Morning (05:00–11:59)", from: 5, to: 12 },
      { id: "afternoon", label: "Afternoon (12:00–16:59)", from: 12, to: 17 },
      { id: "evening", label: "Evening (17:00–22:59)", from: 17, to: 23 },
      { id: "lateNight", label: "Late night (23:00–04:59)", from: 23, to: 5 },
    ];

    const empty = () =>
      parts.map((part) => ({
        part: part.id,
        label: part.label,
        units: 0,
        revenue: 0,
        items: new Map<
          string,
          { id: string; name: string; shortName: string; category?: string; units: number; revenue: number }
        >(),
      }));

    const buckets = empty();

    const partOf = (hour: number) =>
      hour >= 5 && hour < 12
        ? 0
        : hour >= 12 && hour < 17
          ? 1
          : hour >= 17 && hour < 23
            ? 2
            : 3;

    for (const item of items) {
      const bucket = buckets[partOf(item.bill.createdAt.getHours())];
      bucket.units += item.quantity;
      bucket.revenue += item.total;
      const entry = bucket.items.get(item.product.id) ?? {
        id: item.product.id,
        name: item.product.name,
        shortName: item.product.shortName,
        category: item.product.category?.name,
        units: 0,
        revenue: 0,
      };
      entry.units += item.quantity;
      entry.revenue += item.total;
      bucket.items.set(item.product.id, entry);
    }

    const cap = Math.min(Math.max(Math.trunc(limit) || 10, 1), 50);
    const exportPart = (bucket: (typeof buckets)[number]) => {
      const rows = [...bucket.items.values()]
        .map((entry) => ({
          ...entry,
          revenue: round2(entry.revenue),
          shareOfPart:
            bucket.units > 0
              ? round2((entry.units / bucket.units) * 100)
              : 0,
        }))
        .sort((a, b) => b.units - a.units);
      return {
        part: bucket.part,
        label: bucket.label,
        units: bucket.units,
        revenue: round2(bucket.revenue),
        topItems: rows.slice(0, cap),
      };
    };

    return {
      window: window ? { from: window.from, to: window.to } : "last 30 days",
      parts: buckets.map(exportPart),
    };
  },

  /**
   * Products that need attention: out of stock, running low, or selling
   * faster than they can be restocked.
   */
  getStockAlerts: async (userId: string) => {
    const products = await prismaMain.product.findMany({
      where: { userId, ...sellableProduct },
      include: {
        batches: { where: { active: true }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { name: "asc" },
    });

    return products
      .map((product) => {
        const stock = product.batches.reduce(
          (sum, batch) => sum + batch.quantity,
          0,
        );
        return {
          id: product.id,
          name: product.name,
          shortName: product.shortName,
          quantity: stock,
          price: resolveSellingPrice(product.batches),
          batchCount: product.batches.length,
        };
      })
      .filter((product) => product.quantity <= LOW_STOCK_THRESHOLD);
  },

  /**
   * The products that sold the most units.
   *
   * Ranked by units rather than revenue, so the answer is "what moves off
   * the shelf fastest" rather than "what brings in the most money".
   */
  getBestSellers: async (userId: string, page: number, limit: number) => {
    const { skip, take } = calculateSkipAndTake(page || 1, limit || 5);

    const items = await prismaMain.billItem.findMany({
      where: { bill: { userId } },
      select: {
        quantity: true,
        total: true,
        product: {
          select: {
            id: true,
            name: true,
            shortName: true,
            batches: { select: { price: true, quantity: true } },
          },
        },
      },
    });

    const byProduct = new Map<
      string,
      {
        productId: string;
        name: string;
        shortName: string;
        price: number;
        totalQuantitySold: number;
        revenue: number;
      }
    >();

    for (const item of items) {
      const product = item.product;
      const entry = byProduct.get(product.id) ?? {
        productId: product.id,
        name: product.name,
        shortName: product.shortName,
        price: resolveSellingPrice(product.batches),
        totalQuantitySold: 0,
        revenue: 0,
      };
      entry.totalQuantitySold += item.quantity;
      entry.revenue += item.total;
      byProduct.set(product.id, entry);
    }

    const sorted = [...byProduct.values()].sort(
      (a, b) => b.totalQuantitySold - a.totalQuantitySold,
    );

    // A limit of -1 means "everything", which leaves `take` undefined.
    const takeCount = take ?? sorted.length;

    return {
      bestSellers: sorted.slice(skip, skip + takeCount).map((entry) => ({
        ...entry,
        product: {
          id: entry.productId,
          name: entry.name,
          shortName: entry.shortName,
          price: entry.price,
        },
        revenue: round2(entry.revenue),
      })),
      pagination: { page, limit, total: sorted.length },
    };
  },

  /**
   * Admin floor tracking: how long orders take, which waiter served what,
   * and how busy the tables are right now. All times come from the Order
   * lifecycle stamps (orderedAt -> startedAt -> servedAt -> closedAt/paidAt).
   */
  getServiceMetrics: async (userId: string, window?: T_DateWindow) => {
    const from = window?.from ?? addDays(startOfDay(new Date()), -29);
    const to = window?.to ?? endOfDay(new Date());

    const [tableGroups, windowOrders, activeOrders] = await Promise.all([
      prismaMain.diningTable.groupBy({
        by: ["status"],
        where: { userId },
        _count: true,
      }),
      prismaMain.order.findMany({
        where: { userId, orderedAt: { gte: from, lte: to } },
        select: {
          id: true,
          status: true,
          orderedAt: true,
          startedAt: true,
          servedAt: true,
          paidAt: true,
          waiter: { select: { id: true, username: true } },
        },
      }),
      prismaMain.order.findMany({
        where: {
          userId,
          status: { in: ["OPEN", "IN_PROGRESS", "SERVED"] },
        },
        select: {
          id: true,
          status: true,
          orderedAt: true,
          waiter: { select: { id: true, username: true } },
        },
      }),
    ]);

    const avg = (values: number[]) =>
      values.length
        ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length)
        : null;

    const served = windowOrders.filter((o) => o.servedAt);
    const paid = windowOrders.filter((o) => o.paidAt);

    const serviceTimes = served.map((o) =>
      (o.servedAt as Date).getTime() - o.orderedAt.getTime(),
    );
    const tableTimes = paid.map((o) =>
      (o.paidAt as Date).getTime() - o.orderedAt.getTime(),
    );

    // Per-waiter breakdown over the window.
    const waiterMap = new Map<
      string,
      { username: string; orders: number; served: number; serviceTimes: number[] }
    >();
    const waitersOf = (waiter: { id: string; username: string } | null) => {
      if (!waiter) return null;
      let entry = waiterMap.get(waiter.id);
      if (!entry) {
        entry = { username: waiter.username, orders: 0, served: 0, serviceTimes: [] };
        waiterMap.set(waiter.id, entry);
      }
      return entry;
    };
    for (const order of windowOrders) {
      const entry = waitersOf(order.waiter);
      if (!entry) continue;
      entry.orders += 1;
      if (order.servedAt) {
        entry.served += 1;
        entry.serviceTimes.push(
          order.servedAt.getTime() - order.orderedAt.getTime(),
        );
      }
    }
    const activeByWaiter = new Map<string, number>();
    for (const order of activeOrders) {
      if (!order.waiter) continue;
      activeByWaiter.set(
        order.waiter.id,
        (activeByWaiter.get(order.waiter.id) ?? 0) + 1,
      );
    }

    const tables: Record<string, number> = { AVAILABLE: 0, OCCUPIED: 0, RESERVED: 0 };
    for (const group of tableGroups) tables[group.status] = group._count;
    const totalTables = tableGroups.reduce((sum, g) => sum + g._count, 0);

    return {
      window: { from, to },
      tables: {
        total: totalTables,
        available: tables.AVAILABLE ?? 0,
        occupied: tables.OCCUPIED ?? 0,
        reserved: tables.RESERVED ?? 0,
        utilization:
          totalTables > 0
            ? Math.round(((tables.OCCUPIED ?? 0) / totalTables) * 100)
            : 0,
      },
      orders: {
        active: activeOrders.length,
        inWindow: windowOrders.length,
        served: served.length,
        cancelled: windowOrders.filter((o) => o.status === "CANCELLED").length,
        /// orderedAt -> servedAt, in minutes.
        avgServiceTimeMinutes: serviceTimes.length
          ? Math.round(avg(serviceTimes)! / 6000) / 10
          : null,
        /// orderedAt -> paidAt (seat duration), in minutes.
        avgTableMinutes: tableTimes.length
          ? Math.round(avg(tableTimes)! / 6000) / 10
          : null,
        /// orderedAt -> startedAt (kitchen wait), in minutes.
        avgWaitToStartMinutes: (() => {
          const waits = windowOrders
            .filter((o) => o.startedAt)
            .map((o) => (o.startedAt as Date).getTime() - o.orderedAt.getTime());
          return waits.length ? Math.round(avg(waits)! / 6000) / 10 : null;
        })(),
      },
      waiters: [...waiterMap.entries()].map(([id, entry]) => ({
        id,
        username: entry.username,
        orders: entry.orders,
        served: entry.served,
        active: activeByWaiter.get(id) ?? 0,
        avgServiceTimeMinutes: entry.serviceTimes.length
          ? Math.round(avg(entry.serviceTimes)! / 6000) / 10
          : null,
      })),
    };
  },
};
