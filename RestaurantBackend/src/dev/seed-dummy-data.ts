/**
 * Dummy-data seeder for testing the Restaurant Management System and the
 * Sous Assistant's accuracy.
 *
 * Run from RestaurantBackend:
 *   pnpm seed:dummy
 *
 * What it creates for the default admin (resets the admin's restaurant data
 * first so reruns stay deterministic):
 *   - 12 dining tables (capacities 2–8)
 *   - 10 waiter accounts (password: waiter123)
 *   - 6 categories, 25 items (22 sellable + 1 inactive + 2 low/out-of-stock
 *     extras are part of the 25), 4 offers (3 live, 1 expired)
 *   - 48 bills with matching paid/closed orders and order lifecycle stamps
 *     (40 bills fall in the last 30 days; 4 are today; 5 yesterday)
 *
 * Prices are calculated with the same item/offer discount rules as billing.
 * Product quantities are the final stock levels (we do not decrement them
 * again when inserting the historical bills).
 */
import "dotenv/config";
import * as bcrypt from "bcryptjs";
import { prismaMain } from "@/lib/prismaClient";

const round2 = (n: number) => Math.round(n * 100) / 100;

const dt = (month: number, day: number, hour: number, minute = 0) =>
  new Date(2026, month, day, hour, minute, 0, 0);

/* ── Types ─────────────────────────────────────────────────────────────── */

type T_ProductSeed = {
  key: string;
  name: string;
  shortName: string;
  category: string;
  price: number;
  costPrice: number;
  quantity: number;
  active?: boolean;
  discountType?: string | null;
  discount?: number | null;
};

type T_ProductRow = T_ProductSeed & { id: string; categoryId: string };

type T_OfferRow = {
  id: string;
  categoryId: string;
  discountType: string;
  discountValue: number;
  startDate: Date;
  endDate: Date;
  active: boolean;
};

type T_LinePlan = {
  product: T_ProductRow;
  quantity: number;
  unitPrice: number;
  total: number;
};

type T_BillPlan = {
  index: number;
  paidAt: Date;
  table: { id: string; number: number; capacity: number };
  lines: T_LinePlan[];
  total: number;
  discountType: string;
  discount: number;
  finalBillAmount: number;
  waiterId?: string;
  waiterName?: string;
  serviceMinutes?: number;
  turnMinutes?: number;
};

/* ── Seed definitions ──────────────────────────────────────────────────── */

const CATEGORIES = [
  { key: "STR", name: "Starters", shortName: "STR" },
  { key: "MAIN", name: "Mains", shortName: "MAIN" },
  { key: "BRD", name: "Breads & Rice", shortName: "BRD" },
  { key: "DST", name: "Desserts", shortName: "DST" },
  { key: "HOT", name: "Hot Drinks", shortName: "HOT" },
  { key: "CLD", name: "Cold Drinks", shortName: "CLD" },
];

const PRODUCTS: T_ProductSeed[] = [
  // Starters
  { key: "CHMOM", name: "Chicken Momo", shortName: "CHMOM", category: "STR", price: 180, costPrice: 95, quantity: 60 },
  { key: "VGMOM", name: "Veg Momo", shortName: "VGMOM", category: "STR", price: 150, costPrice: 70, quantity: 55 },
  { key: "CHCHI", name: "Chilli Chicken", shortName: "CHCHI", category: "STR", price: 320, costPrice: 190, quantity: 30 },
  { key: "PNTIK", name: "Paneer Tikka", shortName: "PNTIK", category: "STR", price: 280, costPrice: 160, quantity: 4, discountType: "Exact", discount: 20 },
  // Mains
  { key: "CHBIR", name: "Chicken Biryani", shortName: "CHBIR", category: "MAIN", price: 380, costPrice: 220, quantity: 40 },
  { key: "MTCUR", name: "Mutton Curry", shortName: "MTCUR", category: "MAIN", price: 450, costPrice: 280, quantity: 3 },
  { key: "BTCKN", name: "Butter Chicken", shortName: "BTCKN", category: "MAIN", price: 420, costPrice: 240, quantity: 30 },
  { key: "DLBHT", name: "Dal Bhat", shortName: "DLBHT", category: "MAIN", price: 250, costPrice: 110, quantity: 50 },
  { key: "PBMAS", name: "Paneer Butter Masala", shortName: "PBMAS", category: "MAIN", price: 360, costPrice: 190, quantity: 28 },
  { key: "VGTHL", name: "Veg Thali", shortName: "VGTHL", category: "MAIN", price: 300, costPrice: 140, quantity: 35 },
  { key: "STHAL", name: "Seasonal Thali", shortName: "STHAL", category: "MAIN", price: 350, costPrice: 160, quantity: 2, active: false },
  // Breads & Rice
  { key: "NAAN", name: "Butter Naan", shortName: "NAAN", category: "BRD", price: 70, costPrice: 25, quantity: 80 },
  { key: "GNAAN", name: "Garlic Naan", shortName: "GNAAN", category: "BRD", price: 90, costPrice: 32, quantity: 50 },
  { key: "RICE", name: "Steamed Rice", shortName: "RICE", category: "BRD", price: 60, costPrice: 18, quantity: 100 },
  // Desserts
  { key: "GJAM", name: "Gulab Jamun", shortName: "GJAM", category: "DST", price: 140, costPrice: 55, quantity: 40 },
  { key: "KHEER", name: "Kheer", shortName: "KHEER", category: "DST", price: 120, costPrice: 45, quantity: 35 },
  { key: "CLAVA", name: "Chocolate Lava Cake", shortName: "CLAVA", category: "DST", price: 220, costPrice: 90, quantity: 18 },
  // Hot Drinks
  { key: "TEA", name: "Masala Tea", shortName: "TEA", category: "HOT", price: 60, costPrice: 15, quantity: 100 },
  { key: "COFF", name: "Filter Coffee", shortName: "COFF", category: "HOT", price: 90, costPrice: 25, quantity: 60 },
  { key: "HCHOC", name: "Hot Chocolate", shortName: "HCHOC", category: "HOT", price: 140, costPrice: 50, quantity: 20 },
  // Cold Drinks
  { key: "LASSI", name: "Sweet Lassi", shortName: "LASSI", category: "CLD", price: 110, costPrice: 35, quantity: 25, discountType: "Percentage", discount: 5 },
  { key: "LSODA", name: "Lemon Soda", shortName: "LSODA", category: "CLD", price: 80, costPrice: 25, quantity: 45 },
  { key: "MSHAK", name: "Mango Shake", shortName: "MSHAK", category: "CLD", price: 160, costPrice: 55, quantity: 4 },
  { key: "LIME", name: "Fresh Lime", shortName: "LIME", category: "CLD", price: 90, costPrice: 25, quantity: 3 },
  { key: "CCOFF", name: "Cold Coffee", shortName: "CCOFF", category: "CLD", price: 150, costPrice: 50, quantity: 0 },
];

const TABLES = [
  { number: 1, capacity: 4 },
  { number: 2, capacity: 2 },
  { number: 3, capacity: 4 },
  { number: 4, capacity: 6 },
  { number: 5, capacity: 8 },
  { number: 6, capacity: 4 },
  { number: 7, capacity: 2 },
  { number: 8, capacity: 6 },
  { number: 9, capacity: 4 },
  { number: 10, capacity: 8 },
  { number: 11, capacity: 6 },
  { number: 12, capacity: 4 },
];

const WAITERS = [
  { name: "ram", count: 8, baseService: 20 },
  { name: "sita", count: 7, baseService: 24 },
  { name: "hari", count: 6, baseService: 22 },
  { name: "gita", count: 5, baseService: 27 },
  { name: "bikash", count: 5, baseService: 25 },
  { name: "anita", count: 4, baseService: 28 },
  { name: "suresh", count: 4, baseService: 23 },
  { name: "kamala", count: 3, baseService: 30 },
  { name: "dipesh", count: 3, baseService: 26 },
  { name: "puja", count: 3, baseService: 29 },
];

const OFFERS = [
  {
    name: "Lunch Mains 10% Off",
    description: "10% off all main courses during the lunch and dinner menu.",
    discountType: "Percentage",
    discountValue: 10,
    category: "MAIN",
    active: true,
    startDate: dt(10, 26, 0, 0),
    endDate: dt(11, 31, 23, 59),
  },
  {
    name: "Evening Drinks 15% Off",
    description: "15% off cold drinks in the evening.",
    discountType: "Percentage",
    discountValue: 15,
    category: "CLD",
    active: true,
    startDate: dt(10, 26, 0, 0),
    endDate: dt(11, 31, 23, 59),
  },
  {
    name: "Dessert Weekday 20% Off",
    description: "20% off desserts through December.",
    discountType: "Percentage",
    discountValue: 20,
    category: "DST",
    active: true,
    startDate: dt(11, 1, 0, 0),
    endDate: dt(11, 31, 23, 59),
  },
  {
    name: "Festive Starters Rs. 40 Off",
    description: "Flat Rs. 40 off each starter during October.",
    discountType: "Exact",
    discountValue: 40,
    category: "STR",
    active: true,
    startDate: dt(9, 1, 0, 0),
    endDate: dt(9, 31, 23, 59),
  },
];

/** 48 payment timestamps, chronological. 40 are in the last 30 days. */
const BILL_TIMES: Date[] = [
  // Older history: Sep–Nov 3 (8 bills, outside the last 30 days)
  dt(8, 20, 13, 10), dt(8, 28, 19, 30),
  dt(9, 5, 13, 20), dt(9, 12, 20, 10), dt(9, 18, 12, 40),
  dt(9, 24, 19, 50), dt(9, 30, 13, 0), dt(10, 3, 20, 0),

  // Nov 17–30 (16 bills)
  dt(10, 17, 12, 15), dt(10, 18, 19, 30), dt(10, 20, 13, 10), dt(10, 21, 20, 0),
  dt(10, 22, 12, 45), dt(10, 23, 19, 15), dt(10, 24, 13, 35), dt(10, 25, 20, 20),
  dt(10, 26, 12, 25), dt(10, 27, 19, 40), dt(10, 28, 13, 0), dt(10, 28, 20, 10),
  dt(10, 29, 12, 50), dt(10, 29, 19, 50), dt(10, 30, 13, 20), dt(10, 30, 20, 30),

  // Dec 1–14 (15 bills)
  dt(11, 1, 12, 10), dt(11, 2, 19, 20), dt(11, 4, 13, 5), dt(11, 5, 20, 15),
  dt(11, 6, 19, 5), dt(11, 7, 12, 40), dt(11, 8, 13, 50), dt(11, 9, 12, 30),
  dt(11, 9, 20, 5), dt(11, 10, 13, 20), dt(11, 11, 19, 30), dt(11, 12, 13, 15),
  dt(11, 13, 19, 55), dt(11, 14, 12, 30), dt(11, 14, 20, 25),

  // Yesterday (5 bills)
  dt(11, 15, 12, 5), dt(11, 15, 13, 25), dt(11, 15, 18, 45),
  dt(11, 15, 19, 50), dt(11, 15, 20, 40),

  // Today, 16 Dec (4 bills)
  dt(11, 16, 12, 15), dt(11, 16, 13, 35), dt(11, 16, 19, 10), dt(11, 16, 20, 25),
];

const OLDER_COUNT = 8;

/* ── Helpers ───────────────────────────────────────────────────────────── */

function discountAmountFor(lineTotal: number, type: string | null | undefined, value: number | null | undefined) {
  if (!value || value <= 0) return 0;
  if (type === "Percentage") return round2(Math.min(lineTotal, (lineTotal * value) / 100));
  return round2(Math.min(lineTotal, value));
}

function effectiveUnitPrice(product: T_ProductRow, at: Date, offers: T_OfferRow[]) {
  const own = discountAmountFor(product.price, product.discountType, product.discount ?? 0);
  let offerDiscount = 0;
  for (const offer of offers) {
    if (!offer.active) continue;
    if (offer.startDate > at || offer.endDate < at) continue;
    if (offer.categoryId !== product.categoryId) continue;
    offerDiscount = Math.max(offerDiscount, discountAmountFor(product.price, offer.discountType, offer.discountValue));
  }
  return round2(Math.max(0, product.price - Math.max(own, offerDiscount)));
}

function calcFinalAmount(total: number, discountType: string, discount: number) {
  if (discountType === "Percentage") return round2(total - (total * discount) / 100);
  return round2(total - discount);
}

function addLine(map: Map<string, number>, key: string, qty: number) {
  if (qty <= 0) return;
  map.set(key, (map.get(key) ?? 0) + qty);
}

/** Build the item quantities for one bill. */
function lineQuantities(index: number, capacity: number, products: Map<string, T_ProductRow>): Map<string, number> {
  const qty = new Map<string, number>();
  const isOlder = index < OLDER_COUNT;

  if (isOlder) {
    // Large festival / group orders. Core items repeat across all months so
    // most items are not seasonal; Mango Shake appears only in October.
    addLine(qty, "CHMOM", 6);
    addLine(qty, "VGMOM", 4);
    addLine(qty, "CHCHI", 3);
    addLine(qty, "PNTIK", 2);
    addLine(qty, "CHBIR", 4);
    addLine(qty, "MTCUR", 2);
    addLine(qty, "BTCKN", 3);
    addLine(qty, "DLBHT", 3);
    addLine(qty, "PBMAS", 2);
    addLine(qty, "VGTHL", 2);
    addLine(qty, "NAAN", 8);
    addLine(qty, "GNAAN", 5);
    addLine(qty, "RICE", 5);
    addLine(qty, "GJAM", 4);
    addLine(qty, "KHEER", 3);
    addLine(qty, "CLAVA", 3);
    addLine(qty, "TEA", 6);
    addLine(qty, "COFF", 4);
    addLine(qty, "HCHOC", 3);
    addLine(qty, "LASSI", 4);
    addLine(qty, "LSODA", 3);
    addLine(qty, "LIME", 2);

    const paid = BILL_TIMES[index];
    if (paid.getMonth() === 9) {
      // October only: Mango Shake is the clear seasonal item.
      addLine(qty, "MSHAK", 4 + (index % 3));
    }
    return qty;
  }

  const t = index % 4;
  const large = capacity >= 6;
  const feast = capacity >= 8;

  if (t === 0) {
    addLine(qty, "CHMOM", feast ? 3 : large ? 2 : 1 + (index % 2));
    addLine(qty, "CHBIR", large ? 2 : 1);
    addLine(qty, "NAAN", feast ? 4 : large ? 3 : 2);
    addLine(qty, "TEA", large ? 2 : 1);
    addLine(qty, "LASSI", large ? 2 : 1);
  } else if (t === 1) {
    addLine(qty, "VGMOM", feast ? 3 : 2);
    addLine(qty, "PNTIK", 1);
    addLine(qty, "LSODA", large ? 2 : 1);
    addLine(qty, "NAAN", feast ? 3 : 2);
    addLine(qty, "GJAM", large ? 2 : 1);
    if (index % 5 === 1) addLine(qty, "CLAVA", 1);
  } else if (t === 2) {
    addLine(qty, index % 8 === 2 ? "MTCUR" : "BTCKN", feast ? 2 : 1);
    addLine(qty, "GNAAN", feast ? 4 : 2);
    addLine(qty, "RICE", feast ? 3 : large ? 2 : 1);
    addLine(qty, index % 3 === 2 ? "KHEER" : "GJAM", large ? 2 : 1);
    addLine(qty, "LIME", 1);
    if (index % 4 === 2) addLine(qty, "PBMAS", 1);
  } else {
    addLine(qty, index % 6 === 3 ? "VGTHL" : "DLBHT", feast ? 2 : 1);
    addLine(qty, index % 5 === 3 ? "PBMAS" : "CHCHI", large ? 2 : 1);
    addLine(qty, index % 2 === 0 ? "COFF" : "TEA", 1);
    addLine(qty, index % 3 === 0 ? "LSODA" : "KHEER", 1);
    if (large) addLine(qty, "HCHOC", 1);
    if (index % 7 === 3) addLine(qty, "CLAVA", 1);
  }

  // Keep all menu items represented across recent bills too.
  if (index % 8 === 0) addLine(qty, "VGMOM", 1);
  if (index % 9 === 0) addLine(qty, "CHCHI", 1);
  if (index % 10 === 0) addLine(qty, "COFF", 1);
  if (index % 11 === 0) addLine(qty, "RICE", 1);

  return qty;
}

/* ── Main ──────────────────────────────────────────────────────────────── */

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@pos.local").trim().toLowerCase();
  const admin =
    (await prismaMain.user.findFirst({ where: { email: adminEmail } })) ??
    (await prismaMain.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } }));
  if (!admin) throw new Error("No admin user found. Start the backend once or run setup first.");

  console.log(`Seeding dummy data for admin: ${admin.email} (${admin.id})`);

  // Clear only this admin's restaurant data (safe rerun).
  await prismaMain.chatProposal.deleteMany({ where: { userId: admin.id } });
  await prismaMain.bill.deleteMany({ where: { userId: admin.id } });
  await prismaMain.order.deleteMany({ where: { userId: admin.id } });
  await prismaMain.offer.deleteMany({ where: { userId: admin.id } });
  await prismaMain.product.deleteMany({ where: { userId: admin.id } });
  await prismaMain.category.deleteMany({ where: { userId: admin.id } });
  await prismaMain.diningTable.deleteMany({ where: { userId: admin.id } });
  await prismaMain.user.deleteMany({ where: { ownerId: admin.id, role: "WAITER" } });

  // Categories
  const categories = new Map<string, { id: string; name: string }>();
  for (const c of CATEGORIES) {
    const row = await prismaMain.category.create({
      data: { name: c.name, shortName: c.shortName, userId: admin.id },
    });
    categories.set(c.key, row);
  }

  // Tables
  const tables = new Map<number, { id: string; number: number; capacity: number }>();
  for (const t of TABLES) {
    const row = await prismaMain.diningTable.create({
      data: { number: t.number, capacity: t.capacity, status: "AVAILABLE", userId: admin.id },
    });
    tables.set(t.number, row);
  }

  // Products
  const products = new Map<string, T_ProductRow>();
  for (const p of PRODUCTS) {
    const category = categories.get(p.category);
    if (!category) throw new Error(`Missing category ${p.category}`);
    const row = await prismaMain.product.create({
      data: {
        name: p.name,
        shortName: p.shortName,
        categoryId: category.id,
        userId: admin.id,
        price: p.price,
        costPrice: p.costPrice,
        quantity: p.quantity,
        active: p.active ?? true,
        discountType: p.discountType ?? null,
        discount: p.discount ?? null,
      },
    });
    products.set(p.key, { ...p, id: row.id, categoryId: category.id });
  }

  // Offers
  const offers: T_OfferRow[] = [];
  for (const o of OFFERS) {
    const category = categories.get(o.category);
    if (!category) throw new Error(`Missing offer category ${o.category}`);
    const row = await prismaMain.offer.create({
      data: {
        name: o.name,
        description: o.description,
        discountType: o.discountType,
        discountValue: o.discountValue,
        categoryId: category.id,
        active: o.active,
        startDate: o.startDate,
        endDate: o.endDate,
        userId: admin.id,
      },
    });
    offers.push({
      id: row.id,
      categoryId: category.id,
      discountType: o.discountType,
      discountValue: o.discountValue,
      startDate: o.startDate,
      endDate: o.endDate,
      active: o.active,
    });
  }

  // Waiters
  const waiterPasswordHash = await bcrypt.hash("waiter123", 10);
  const waiters = new Map<string, { id: string; name: string; baseService: number }>();
  for (const w of WAITERS) {
    const row = await prismaMain.user.create({
      data: {
        username: w.name,
        email: `${w.name}@pos.local`,
        password: waiterPasswordHash,
        role: "WAITER",
        ownerId: admin.id,
      },
    });
    waiters.set(w.name, { id: row.id, name: w.name, baseService: w.baseService });
  }

  // Plan bills first so waiters can be assigned by bill value.
  const plans: T_BillPlan[] = BILL_TIMES.map((paidAt, index) => {
    const tableNumber = (index % 12) + 1;
    const table = tables.get(tableNumber);
    if (!table) throw new Error(`Missing table ${tableNumber}`);

    const quantities = lineQuantities(index, table.capacity, products);
    const lines: T_LinePlan[] = [];
    let total = 0;

    for (const [key, quantity] of quantities) {
      const product = products.get(key);
      if (!product) throw new Error(`Missing product ${key}`);
      if (product.active === false) continue;
      const unitPrice = effectiveUnitPrice(product, paidAt, offers);
      const lineTotal = round2(unitPrice * quantity);
      total += lineTotal;
      lines.push({ product, quantity, unitPrice, total: lineTotal });
    }

    const discountType = index % 6 === 5 ? "Percentage" : "Percentage";
    const discount = index % 6 === 5 ? 5 : 0;
    const billTotal = round2(total);
    return {
      index,
      paidAt,
      table,
      lines,
      total: billTotal,
      discountType,
      discount,
      finalBillAmount: calcFinalAmount(billTotal, discountType, discount),
    };
  });

  // Assign waiters round-robin across bills sorted by value so every waiter
  // gets a realistic mix of large and small bills while respecting the target
  // bill counts above (sums to the number of seeded bills).
  const sortedByValue = [...plans].sort((a, b) => b.total - a.total);
  const remaining = WAITERS.map((w) => ({ ...w, remaining: w.count }));
  let cursor = 0;
  while (cursor < sortedByValue.length) {
    let assignedAny = false;
    for (const w of remaining) {
      if (w.remaining <= 0 || cursor >= sortedByValue.length) continue;
      const plan = sortedByValue[cursor++];
      plan.waiterId = waiters.get(w.name)!.id;
      plan.waiterName = w.name;
      w.remaining -= 1;
      assignedAny = true;
    }
    if (!assignedAny) break;
  }
  if (cursor !== plans.length) throw new Error("Waiter bill counts do not add up to total bills");

  // Build orders + bills.
  const lastBill = await prismaMain.bill.findFirst({ orderBy: { billNumber: "desc" }, select: { billNumber: true } });
  const lastOrder = await prismaMain.order.findFirst({ orderBy: { orderNumber: "desc" }, select: { orderNumber: true } });
  let nextBillNumber = (lastBill?.billNumber ?? 0) + 1;
  let nextOrderNumber = (lastOrder?.orderNumber ?? 0) + 1;

  let totalRevenue = 0;
  let totalCost = 0;

  for (const plan of plans) {
    const waiter = waiters.get(plan.waiterName!);
    if (!waiter) throw new Error(`Missing waiter ${plan.waiterName}`);
    const serviceMinutes = waiter.baseService + ((plan.index * 5) % 7) - 3;
    const turnMinutes =
      serviceMinutes + 8 + (plan.index % 3) * 3 + (plan.table.capacity >= 6 ? 8 : 0);
    const orderedAt = new Date(plan.paidAt.getTime() - turnMinutes * 60_000);
    const startedAt = new Date(orderedAt.getTime() + (2 + (plan.index % 4)) * 60_000);
    const servedAt = new Date(orderedAt.getTime() + serviceMinutes * 60_000);

    const orderData = {
      orderNumber: nextOrderNumber,
      tableId: plan.table.id,
      userId: admin.id,
      waiterId: waiter.id,
      status: "CLOSED",
      notes: null,
      total: plan.total,
      orderedAt,
      startedAt,
      servedAt,
      closedAt: plan.paidAt,
      paidAt: plan.paidAt,
      createdAt: orderedAt,
      updatedAt: plan.paidAt,
      items: {
        create: plan.lines.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          total: line.total,
          createdAt: orderedAt,
          updatedAt: orderedAt,
        })),
      },
    };

    const billNumber = nextBillNumber;
    const orderNumber = nextOrderNumber;
    nextOrderNumber += 1;
    nextBillNumber += 1;

    await prismaMain.$transaction(async (tx) => {
      const order = await tx.order.create({ data: orderData });
      await tx.bill.create({
        data: {
          billNumber,
          userId: admin.id,
          tableId: plan.table.id,
          orderId: order.id,
          waiterId: waiter.id,
          total: plan.total,
          discountType: plan.discountType,
          discount: plan.discount,
          finalBillAmount: plan.finalBillAmount,
          paidAt: plan.paidAt,
          createdAt: plan.paidAt,
          updatedAt: plan.paidAt,
          billItems: {
            create: plan.lines.map((line) => ({
              productId: line.product.id,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              total: line.total,
              createdAt: plan.paidAt,
              updatedAt: plan.paidAt,
            })),
          },
        },
      });
    });

    plan.serviceMinutes = serviceMinutes;
    plan.turnMinutes = turnMinutes;
    totalRevenue += plan.finalBillAmount;
    for (const line of plan.lines) totalCost += line.product.costPrice * line.quantity;
  }

  // Summary
  const [tableCount, itemCount, waiterCount, offerCount, billCount, orderCount] = await Promise.all([
    prismaMain.diningTable.count({ where: { userId: admin.id } }),
    prismaMain.product.count({ where: { userId: admin.id } }),
    prismaMain.user.count({ where: { ownerId: admin.id, role: "WAITER" } }),
    prismaMain.offer.count({ where: { userId: admin.id } }),
    prismaMain.bill.count({ where: { userId: admin.id } }),
    prismaMain.order.count({ where: { userId: admin.id } }),
  ]);

  console.log("\nDummy data seeded successfully!");
  console.log({
    admin: admin.email,
    tables: tableCount,
    waiters: waiterCount,
    categories: categories.size,
    items: itemCount,
    offers: offerCount,
    bills: billCount,
    orders: orderCount,
    seededRevenue: round2(totalRevenue),
    seededCost: round2(totalCost),
    seededProfit: round2(totalRevenue - totalCost),
    waiterLoginPassword: "waiter123",
    billDateRange: `${BILL_TIMES[0].toISOString()} → ${BILL_TIMES[BILL_TIMES.length - 1].toISOString()}`,
  });
  console.log("Top waiter by bill value:", sortedByValue[0].waiterName);
  console.log("Today bills:", plans.filter((p) => p.paidAt.toDateString() === dt(11, 16, 0, 0).toDateString()).length);
  console.log("Last-30-days bills:", plans.filter((p) => p.paidAt >= dt(10, 17, 0, 0)).length);
}

main()
  .catch((error) => {
    console.error("Dummy seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prismaMain.$disconnect();
  });
