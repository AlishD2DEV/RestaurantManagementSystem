/**
 * The chatbot's tool whitelist.
 *
 * READ tools are fixed, zod-argument-checked, row-capped (<= 50) and always
 * scoped to the authenticated userId. There is no raw-SQL tool, no way to
 * touch the User table, and bills are read-only.
 *
 * PROPOSE tools never write anything: they validate the model's arguments and
 * build a proposal through ChatProposalService (see service.ts), which the
 * user has to confirm in the app.
 */

import z from "zod";
import { prismaMain } from "@/lib/prismaClient";
import { ProductService } from "@/modules/product/service";
import { CategoryService } from "@/modules/categories/service";
import { BatchService } from "@/modules/batch/service";
import { OfferService } from "@/modules/offer/service";
import { BillService } from "@/modules/bill/service";
import { DashboardService } from "@/modules/dashboard/service";
import { resolveSellingPrice } from "@/utils/pricing";
import { searchKnowledge } from "./knowledge";

const MAX_ROWS = 50;
const MAX_RESULT_CHARS = 8_000;

const clampLimit = (value: number | undefined, fallback = 20) =>
  Math.min(Math.max(Math.trunc(value ?? fallback), 1), MAX_ROWS);

const dayString = /^\d{4}-\d{2}-\d{2}$/;
const day = (value: string) => new Date(`${value}T00:00:00`);
const endOfDay = (value: string) => new Date(`${value}T23:59:59.999`);

/** Build the optional date window the performance tools accept. */
const toolWindow = (args: Record<string, unknown>) => {
  const from = typeof args.from === "string" ? args.from : undefined;
  const to = typeof args.to === "string" ? args.to : undefined;
  return from && to ? { from: day(from), to: endOfDay(to) } : undefined;
};

const windowSchema = z.object({
  from: z.string().regex(dayString).optional(),
  to: z.string().regex(dayString).optional(),
});

const asJson = (value: unknown): string => {
  const text = JSON.stringify(value, null, 1) ?? String(value);
  return text.length > MAX_RESULT_CHARS
    ? `${text.slice(0, MAX_RESULT_CHARS)}\n…truncated`
    : text;
};

export type T_ToolDef = {
  name: string;
  description: string;
  schema: z.ZodType;
};

/* ── Read tools ──────────────────────────────────────────────────────────── */

export const readToolDefs: T_ToolDef[] = [
  {
    name: "search_docs",
    description:
      "Search the app's help docs (billing, pricing, offers, discounts, categories, dashboard, shortcuts, images, active flags). Rewrite the question into keywords, including synonyms (sale -> offer/discount). Use for 'how does X work' questions. Never for live numbers.",
    schema: z.object({ query: z.string().min(1).max(200) }),
  },
  {
    name: "list_categories",
    description: "List the restaurant's categories (name, short code, active flag).",
    schema: z.object({
      search: z.string().max(100).optional(),
      active: z.boolean().optional(),
      limit: z.number().int().min(1).max(MAX_ROWS).optional(),
    }),
  },
  {
    name: "search_products",
    description:
      "Search items by name, short code or category. Returns id, name, short name, category, current selling price and stock. Use get_product_details for batches.",
    schema: z.object({
      search: z.string().max(100).optional(),
      limit: z.number().int().min(1).max(MAX_ROWS).optional(),
    }),
  },
  {
    name: "get_product_details",
    description:
      "One item with all its batches (number, cost, price, quantity, active), its total stock and its current selling price. Give productId, or name if you only know the name.",
    schema: z.object({
      productId: z.string().min(1).max(64).optional(),
      name: z.string().min(1).max(100).optional(),
    }),
  },
  {
    name: "low_stock_products",
    description:
      "Sellable items whose total stock is at or below the low-stock threshold (5 units).",
    schema: z.object({}),
  },
  {
    name: "get_sales_summary",
    description:
      "Revenue and bills per day plus profit and margin for a date range (YYYY-MM-DD, inclusive). Without dates: last 30 days. Use for sales-by-period and profit questions.",
    schema: z.object({
      from: z.string().regex(dayString).optional(),
      to: z.string().regex(dayString).optional(),
      range: z.enum(["day", "week", "month"]).optional(),
    }),
  },
  {
    name: "best_sellers",
    description: "Best-selling items ranked by units sold, with revenue.",
    schema: z.object({ limit: z.number().int().min(1).max(MAX_ROWS).optional() }),
  },
  {
    name: "list_bills",
    description: "Recent bills, newest first, paginated. Read-only.",
    schema: z.object({
      page: z.number().int().min(1).max(1000).optional(),
      limit: z.number().int().min(1).max(MAX_ROWS).optional(),
    }),
  },
  {
    name: "get_bill",
    description: "One bill with its line items and totals. Read-only.",
    schema: z.object({ billId: z.string().min(1).max(64) }),
  },
  {
    name: "list_offers",
    description:
      "List offers with discount, products/categories covered, dates and whether they are live right now.",
    schema: z.object({
      search: z.string().max(100).optional(),
      limit: z.number().int().min(1).max(MAX_ROWS).optional(),
    }),
  },
  {
    name: "get_dashboard_summary",
    description:
      "Headline dashboard numbers: today / yesterday / this month / all-time revenue and bill counts.",
    schema: z.object({}),
  },
  {
    name: "table_performance",
    description:
      "Which dining tables perform best: revenue, bills, average bill value, orders, average service time and average turn time per table, ranked by revenue. Use for 'which table earns most / is busiest / is slowest' questions. Defaults to the last 30 days; pass from/to (YYYY-MM-DD) for another period.",
    schema: windowSchema,
  },
  {
    name: "waiter_performance",
    description:
      "Which waiter performs best: revenue, bills, items sold, orders, served orders, active orders, average service time and average turn time per waiter, ranked by revenue then served orders. Use for 'best waiter / who serves the most / overall waiter performance' questions. Defaults to the last 30 days; pass from/to for another period.",
    schema: windowSchema,
  },
  {
    name: "item_daypart_performance",
    description:
      "Item demand split into morning, afternoon, evening and late-night: units, revenue and the top items in each daypart. Use for 'which item sells more in the afternoon/evening' and for menu planning by time of day. Defaults to the last 30 days; pass from/to for another period.",
    schema: z.object({
      from: z.string().regex(dayString).optional(),
      to: z.string().regex(dayString).optional(),
      limit: z.number().int().min(1).max(MAX_ROWS).optional(),
    }),
  },
  {
    name: "sales_by_hour",
    description:
      "Bill count and revenue for each hour of the day (0–23), so peak and quiet hours stand out. Use for staffing and offer timing. Defaults to the last 30 days; pass from/to for another period.",
    schema: windowSchema,
  },
];

const executeReadTool = async (
  name: string,
  args: Record<string, unknown>,
  userId: string,
): Promise<string> => {
  switch (name) {
    case "search_docs": {
      const hits = await searchKnowledge(String(args.query ?? ""));
      if (!hits.length)
        return JSON.stringify({
          found: 0,
          note: "No doc chunks matched. Say the docs don't cover it.",
        });
      return asJson({
        found: hits.length,
        chunks: hits.map((hit) => ({
          title: hit.title,
          content: hit.content.slice(0, 1200),
        })),
      });
    }

    case "list_categories": {
      const result = await CategoryService.index(
        1,
        clampLimit(args.limit as number | undefined),
        typeof args.search === "string" ? args.search : "",
        userId,
        args.active as boolean | undefined,
      );
      return asJson({
        total: result.pagination.total,
        categories: result.categories.map((category) => ({
          id: category.id,
          name: category.name,
          shortName: category.shortName,
          active: category.active,
        })),
      });
    }

    case "search_products": {
      const result = await ProductService.index(
        1,
        clampLimit(args.limit as number | undefined),
        typeof args.search === "string" ? args.search : "",
        userId,
      );
      return asJson({
        total: result.pagination.total,
        products: result.products.map(
          (product: {
            id: string;
            name: string;
            shortName: string;
            active: boolean;
            category?: { name: string };
            price?: number;
            totalQuantity?: number;
          }) => ({
            id: product.id,
            name: product.name,
            shortName: product.shortName,
            category: product.category?.name,
            price: product.price,
            stock: product.totalQuantity,
            active: product.active,
          }),
        ),
      });
    }

    case "get_product_details": {
      let productId = typeof args.productId === "string" ? args.productId : "";
      if (!productId && typeof args.name === "string") {
        const match = await ProductService.getByName(args.name, userId);
        if (!match)
          return JSON.stringify({ found: false, note: "No item with that name." });
        productId = match.id;
      }
      if (!productId) return JSON.stringify({ error: "productId or name is required" });

      const product = await ProductService.getById(productId, userId);
      const batches = await BatchService.getByProductId(productId, userId);
      return asJson({
        id: product.id,
        name: product.name,
        shortName: product.shortName,
        active: product.active,
        category: product.category?.name,
        discountType: product.discountType,
        discount: product.discount,
        image: product.image,
        stock: batches.reduce((sum, batch) => sum + Number(batch.quantity), 0),
        sellingPrice: resolveSellingPrice(batches),
        batches: batches.map((batch) => ({
          id: batch.id,
          batchNumber: batch.batchNumber,
          costPrice: batch.costPrice,
          price: batch.price,
          quantity: batch.quantity,
          active: batch.active,
          createdAt: batch.createdAt,
        })),
      });
    }

    case "low_stock_products": {
      const alerts = await DashboardService.getStockAlerts(userId);
      return asJson({ threshold: 5, count: alerts.length, products: alerts.slice(0, MAX_ROWS) });
    }

    case "get_sales_summary": {
      const from = typeof args.from === "string" ? args.from : undefined;
      const to = typeof args.to === "string" ? args.to : undefined;
      const range = (args.range as "day" | "week" | "month" | undefined) ?? "day";
      const window =
        from && to
          ? { from: day(from), to: endOfDay(to) }
          : undefined;

      const [revenueTrend, profit] = await Promise.all([
        DashboardService.getRevenueTrend(userId, range, window),
        DashboardService.getProfitAndMargin(userId, window),
      ]);
      return asJson({ window: window ? { from, to } : "default (last 30 days)", revenueTrend, profit });
    }

    case "best_sellers": {
      const result = await DashboardService.getBestSellers(
        userId,
        1,
        clampLimit(args.limit as number | undefined, 10),
      );
      return asJson(result);
    }

    case "list_bills": {
      const result = await BillService.index(
        Number(args.page) || 1,
        clampLimit(args.limit as number | undefined),
        userId,
      );
      return asJson({
        pagination: result.pagination,
        bills: result.bills.map(
          (bill: {
            id: string;
            billNumber?: number;
            finalBillAmount: number;
            total: number;
            createdAt: Date;
          }) => ({
            id: bill.id,
            billNumber: bill.billNumber,
            total: bill.total,
            finalBillAmount: bill.finalBillAmount,
            createdAt: bill.createdAt,
          }),
        ),
      });
    }

    case "get_bill": {
      const bill = await BillService.getById(String(args.billId ?? ""), userId);
      return asJson(bill);
    }

    case "list_offers": {
      const result = await OfferService.index(
        1,
        clampLimit(args.limit as number | undefined),
        typeof args.search === "string" ? args.search : "",
        userId,
      );
      return asJson({
        total: result.pagination.total,
        offers: result.offers.map(
          (offer: {
            id: string;
            name: string;
            description: string | null;
            discountType: string;
            discountValue: number;
            active: boolean;
            isLive: boolean;
            startDate: Date | null;
            endDate: Date | null;
            products: { product: { id: string; name: string } }[];
          }) => ({
            id: offer.id,
            name: offer.name,
            description: offer.description,
            discountType: offer.discountType,
            discountValue: offer.discountValue,
            active: offer.active,
            isLive: offer.isLive,
            startDate: offer.startDate,
            endDate: offer.endDate,
            products: offer.products.map((link) => link.product.name),
          }),
        ),
      });
    }

    case "get_dashboard_summary":
      return asJson(await DashboardService.getSummary(userId));

    case "table_performance":
      return asJson(
        await DashboardService.getTablePerformance(userId, toolWindow(args)),
      );

    case "waiter_performance":
      return asJson(
        await DashboardService.getWaiterPerformance(userId, toolWindow(args)),
      );

    case "item_daypart_performance":
      return asJson(
        await DashboardService.getItemDaypartPerformance(
          userId,
          toolWindow(args),
          typeof args.limit === "number" ? args.limit : undefined,
        ),
      );

    case "sales_by_hour":
      return asJson(
        await DashboardService.getSalesByHour(userId, toolWindow(args)),
      );

    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
};

/**
 * Run a read tool. Arguments are validated HERE (the model's JSON is never
 * trusted) and any failure becomes a tool message instead of a crash.
 */
export const runReadTool = async (
  name: string,
  rawArgs: string,
  userId: string,
): Promise<string> => {
  const def = readToolDefs.find((tool) => tool.name === name);
  if (!def) return JSON.stringify({ error: `Unknown tool: ${name}` });

  let parsedArgs: Record<string, unknown>;
  try {
    parsedArgs = def.schema.parse(
      rawArgs ? JSON.parse(rawArgs) : {},
    ) as Record<string, unknown>;
  } catch (error) {
    return JSON.stringify({
      error: "Invalid arguments",
      detail: error instanceof z.ZodError ? error.issues[0]?.message : "bad input",
    });
  }

  try {
    return await executeReadTool(name, parsedArgs, userId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool failed";
    return JSON.stringify({ error: message });
  }
};

/* ── Propose tools (never write on their own) ────────────────────────────── */

const discountType = z.enum(["Exact", "Percentage"]);

export const proposeToolDefs: T_ToolDef[] = [
  {
    name: "propose_create_products",
    description:
      "Propose creating up to 100 items. The user must confirm before anything is saved. category is the category name as the user typed it; missing prices/quantities are flagged as warnings, never guessed.",
    schema: z.object({
      items: z
        .array(
          z.object({
            name: z.string().min(1).max(100),
            category: z.string().min(1).max(100).optional(),
            costPrice: z.number().positive().optional(),
            price: z.number().positive().optional(),
            quantity: z.number().nonnegative().optional(),
            discountType: discountType.optional(),
            discount: z.number().nonnegative().optional(),
            active: z.boolean().optional(),
          }),
        )
        .min(1)
        .max(100),
    }),
  },
  {
    name: "propose_create_category",
    description: "Propose creating a category (short code optional, max 3 chars).",
    schema: z.object({
      name: z.string().min(1).max(100),
      shortName: z.string().min(1).max(3).optional(),
      active: z.boolean().optional(),
    }),
  },
  {
    name: "propose_update_product",
    description:
      "Propose editing an item. Only send the fields that change; the preview shows old -> new for each. No image changes and no deletes.",
    schema: z.object({
      productId: z.string().min(1).max(64),
      name: z.string().min(1).max(100).optional(),
      shortName: z.string().min(1).max(5).optional(),
      categoryId: z.string().min(1).max(64).optional(),
      discountType: discountType.nullable().optional(),
      discount: z.number().nonnegative().nullable().optional(),
      active: z.boolean().optional(),
    }),
  },
  {
    name: "propose_update_category",
    description: "Propose editing a category. Only send the fields that change.",
    schema: z.object({
      categoryId: z.string().min(1).max(64),
      name: z.string().min(1).max(100).optional(),
      shortName: z.string().min(1).max(3).optional(),
      active: z.boolean().optional(),
    }),
  },
  {
    name: "propose_create_offer",
    description:
      "Propose creating an offer/discount. discountType Exact = flat amount, Percentage = percent. Cover products by productNames (matched server-side) or categoryId.",
    schema: z.object({
      name: z.string().min(1).max(100),
      description: z.string().max(500).optional(),
      discountType: discountType,
      discountValue: z.number().positive(),
      categoryId: z.string().min(1).max(64).optional(),
      productNames: z.array(z.string().min(1).max(100)).max(50).optional(),
      productIds: z.array(z.string().min(1).max(64)).max(50).optional(),
      active: z.boolean().optional(),
      startDate: z.string().regex(dayString).optional(),
      endDate: z.string().regex(dayString).optional(),
    }),
  },
  {
    name: "propose_update_offer",
    description: "Propose editing an offer. Only send the fields that change.",
    schema: z.object({
      offerId: z.string().min(1).max(64),
      name: z.string().min(1).max(100).optional(),
      description: z.string().max(500).nullable().optional(),
      discountType: discountType.optional(),
      discountValue: z.number().positive().optional(),
      categoryId: z.string().min(1).max(64).nullable().optional(),
      productNames: z.array(z.string().min(1).max(100)).max(50).optional(),
      productIds: z.array(z.string().min(1).max(64)).max(50).optional(),
      active: z.boolean().optional(),
      startDate: z.string().regex(dayString).nullable().optional(),
      endDate: z.string().regex(dayString).nullable().optional(),
    }),
  },
  {
    name: "propose_add_batch",
    description:
      "Propose adding a batch (restock) to a product: cost price, selling price and quantity.",
    schema: z.object({
      productId: z.string().min(1).max(64),
      costPrice: z.number().positive(),
      price: z.number().positive(),
      quantity: z.number().nonnegative().optional(),
      batchNumber: z.string().max(50).optional(),
    }),
  },
  {
    name: "propose_update_batch",
    description: "Propose editing a batch (price, quantity, batch number, active).",
    schema: z.object({
      batchId: z.string().min(1).max(64),
      batchNumber: z.string().max(50).optional(),
      costPrice: z.number().positive().optional(),
      price: z.number().positive().optional(),
      quantity: z.number().nonnegative().optional(),
      active: z.boolean().optional(),
    }),
  },
];

/** Validate the model's propose_* arguments. Throws ZodError on bad input. */
export const parseProposeArgs = (
  name: string,
  rawArgs: string,
): Record<string, unknown> => {
  const def = proposeToolDefs.find((tool) => tool.name === name);
  if (!def) throw new Error(`Unknown tool: ${name}`);
  const parsed = def.schema.parse(rawArgs ? JSON.parse(rawArgs) : {});
  return parsed as Record<string, unknown>;
};

/**
 * Resolve `productNames` (what the model usually has) into real product ids,
 * exact case-insensitive name match, scoped to the user. Unmatched names are
 * reported so the proposal can warn about them instead of silently dropping.
 */
export const resolveProductIds = async (
  userId: string,
  names: string[] | undefined,
  ids: string[] | undefined,
): Promise<{ productIds: string[]; unmatched: string[] }> => {
  const resolved = new Set<string>(ids ?? []);
  const unmatched: string[] = [];

  for (const name of names ?? []) {
    const match = await prismaMain.product.findFirst({
      where: { userId, name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    if (match) resolved.add(match.id);
    else unmatched.push(name);
  }

  return { productIds: [...resolved], unmatched };
};

/** The tool list handed to OpenRouter: reads + proposes, JSON-schema form. */
export const toolDefsAsJson = (defs: T_ToolDef[]) =>
  defs.map((def) => {
    const { $schema: _schema, ...parameters } = z.toJSONSchema(def.schema) as Record<
      string,
      unknown
    >;
    return {
      type: "function" as const,
      function: {
        name: def.name,
        description: def.description,
        parameters: { ...parameters, additionalProperties: false },
      },
    };
  });
