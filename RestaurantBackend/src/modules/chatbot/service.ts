/**
 * Chat proposals: the ONLY thing the chatbot ever writes.
 *
 * The model proposes (via propose_* tools), we store a ChatProposal row with
 * a deterministic preview (short names, category matches, duplicates, old ->
 * new diffs all computed HERE, never by the LLM), and nothing touches the
 * business tables until the owner confirms through confirmProposal — which
 * re-validates with the module's own zod validators and runs the existing
 * services, so every rule still applies.
 *
 * userId always comes from the session. Ownership, pending status and expiry
 * are enforced on every read/confirm/cancel.
 */

import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";
import { CustomError, ValidationError } from "@/errors/CustomError";
import { ProductService } from "@/modules/product/service";
import { CategoryService } from "@/modules/categories/service";
import { BatchService } from "@/modules/batch/service";
import { OfferService } from "@/modules/offer/service";
import {
  validateProductCreate,
  validateProductUpdate,
} from "@/modules/product/validator";
import {
  categoryCreateInputSchema,
  type T_CategoryCreateInput,
} from "@/modules/categories/validator";
import {
  batchCreateInputSchema,
  batchUpdateInputSchema,
} from "@/modules/batch/validator";
import {
  offerCreateInputSchema,
  offerUpdateInputSchema,
  type T_OfferCreateInput,
} from "@/modules/offer/validator";
import {
  detectDuplicateIndexes,
  generateShortName,
  matchCategory,
  type T_ExistingCategory,
} from "./extract";
import { resolveProposalState, proposalStateError } from "./proposal-state";
import { resolveProductIds } from "./tools";

export const PROPOSAL_TTL_MS = 30 * 60 * 1000;
const MAX_BULK_ITEMS = 100;

export const PROPOSAL_TYPES = [
  "create_products",
  "create_category",
  "update_product",
  "update_category",
  "create_offer",
  "update_offer",
  "add_batch",
  "update_batch",
] as const;
export type T_ProposalType = (typeof PROPOSAL_TYPES)[number];

/* ── Preview shapes (what the confirmation card renders) ─────────────────── */

export type T_PreviewRow = {
  index: number;
  name: string;
  shortName?: string;
  category?: string;
  /** The category doesn't exist yet and would be created on confirm. */
  newCategory?: boolean;
  costPrice?: number;
  price?: number;
  quantity?: number;
  discountType?: string;
  discount?: number;
  active?: boolean;
  warnings: string[];
};

export type T_DiffRow = { field: string; from: string; to: string };

export type T_Preview =
  | { kind: "rows"; rows: T_PreviewRow[] }
  | { kind: "diff"; diffs: T_DiffRow[] }
  | { kind: "fields"; fields: { label: string; value: string }[] };

export type T_ProposalPayload = {
  args: Record<string, unknown>;
  preview: T_Preview;
  warnings: string[];
};

export type T_ProposalDto = {
  id: string;
  type: T_ProposalType;
  status: string;
  preview: T_Preview;
  warnings: string[];
  createdAt: string;
  expiresAt: string;
};

export type T_ItemResult = {
  index: number;
  name: string;
  ok: boolean;
  message: string;
  id?: string;
};

const dto = (row: {
  id: string;
  type: string;
  status: string;
  payload: unknown;
  createdAt: Date;
  expiresAt: Date;
}): T_ProposalDto => {
  const payload = row.payload as T_ProposalPayload;
  return {
    id: row.id,
    type: row.type as T_ProposalType,
    status: row.status,
    preview: payload.preview,
    warnings: payload.warnings ?? [],
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  };
};

/* ── Pure state rule (unit tested in proposal-state.ts) ──────────────────── */

const loadPending = async (userId: string, proposalId: string) => {
  const proposal = await prismaMain.chatProposal.findUnique({
    where: { id: proposalId },
  });
  const state = resolveProposalState(proposal, userId);
  if (!state.ok) throw proposalStateError(state);
  return proposal!;
};

/* ── Shared helpers for building previews ────────────────────────────────── */

const label = (field: string) =>
  ({
    name: "Name",
    shortName: "Short name",
    categoryId: "Category",
    discountType: "Discount type",
    discount: "Discount",
    active: "Active",
    costPrice: "Cost price",
    price: "Price",
    quantity: "Quantity",
    batchNumber: "Batch number",
    description: "Description",
    discountValue: "Discount value",
    startDate: "Start date",
    endDate: "End date",
  })[field] ?? field;

const show = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value);
};

const diffFields = (
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  fields: string[],
): T_DiffRow[] =>
  fields
    .filter((field) => show(before[field]) !== show(after[field]))
    .map((field) => ({
      field: label(field),
      from: show(before[field]),
      to: show(after[field]),
    }));

/* ── create_products preview ─────────────────────────────────────────────── */

type T_CreateProductItem = {
  name: string;
  category?: string;
  costPrice?: number;
  price?: number;
  quantity?: number;
  discountType?: "Exact" | "Percentage";
  discount?: number;
  active?: boolean;
};

const buildCreateProductsPreview = async (
  userId: string,
  items: T_CreateProductItem[],
): Promise<{ preview: T_Preview; warnings: string[]; payloadArgs: Record<string, unknown> }> => {
  const [categories, existingProducts] = await Promise.all([
    prismaMain.category.findMany({
      where: { userId },
      select: { id: true, name: true, shortName: true },
    }),
    prismaMain.product.findMany({
      where: { userId },
      select: { name: true, shortName: true },
    }),
  ]);

  const existingCategoryList: T_ExistingCategory[] = categories;
  const takenCategoryShortNames = categories.map((category) => category.shortName);
  const takenProductShortNames = existingProducts.map((product) => product.shortName);
  const takenNames = new Set(existingProducts.map((product) => product.name.trim().toLowerCase()));

  // Resolve categories first so short names don't collide across new ones.
  const resolved = items.map((item) => {
    const match = item.category ? matchCategory(item.category, existingCategoryList) : null;
    if (match) return { categoryId: match.categoryId, categoryName: match.name, newCategory: false };
    if (item.category)
      return { categoryId: undefined, categoryName: item.category, newCategory: true };
    return { categoryId: undefined, categoryName: undefined, newCategory: false };
  });

  const newCategoryNames = [
    ...new Set(
      resolved
        .filter((entry) => entry.newCategory && entry.categoryName)
        .map((entry) => entry.categoryName as string),
    ),
  ];
  const newCategoryShortNames = new Map<string, string>();
  const categoryShortPool = [...takenCategoryShortNames];
  for (const name of newCategoryNames) {
    const shortName = generateShortName(name, categoryShortPool, 3);
    newCategoryShortNames.set(name, shortName ?? "NEW");
    if (shortName) categoryShortPool.push(shortName);
  }

  // Short names: deterministic, unique against the DB AND the pasted list.
  const shortNamePool = [...takenProductShortNames];
  const generatedShortNames: string[] = [];
  for (const item of items) {
    const shortName = generateShortName(item.name, shortNamePool);
    generatedShortNames.push(shortName ?? "ITEM");
    if (shortName) shortNamePool.push(shortName);
  }

  const duplicateIndexes = detectDuplicateIndexes(
    items.map((item, index) => ({
      name: item.name,
      shortName: generatedShortNames[index],
    })),
  );

  const rows: T_PreviewRow[] = items.map((item, index) => {
    const warnings: string[] = [];
    const entry = resolved[index];

    if (item.costPrice === undefined) warnings.push("Missing cost price");
    if (item.price === undefined) warnings.push("Missing selling price");
    if (item.quantity === undefined) warnings.push("Missing quantity");
    if (!item.category) warnings.push("No category given");
    if (duplicateIndexes.has(index)) warnings.push("Duplicate of an earlier line");
    if (takenNames.has(item.name.trim().toLowerCase()))
      warnings.push("A product with this name already exists");
    if (item.discountType && item.discount === undefined)
      warnings.push("Discount type without a value");
    if (
      item.discountType === "Percentage" &&
      item.discount !== undefined &&
      item.discount > 100
    )
      warnings.push("Percentage discount cannot exceed 100");

    return {
      index: index + 1,
      name: item.name,
      shortName: generatedShortNames[index],
      category: entry.categoryName,
      newCategory: entry.newCategory || undefined,
      costPrice: item.costPrice,
      price: item.price,
      quantity: item.quantity,
      discountType: item.discountType,
      discount: item.discount,
      active: item.active,
      warnings,
    };
  });

  const warnings: string[] = [];
  if (newCategoryNames.length)
    warnings.push(
      `New categories to be created: ${newCategoryNames.join(", ")}`,
    );
  const flagged = rows.filter((row) => row.warnings.length);
  if (flagged.length)
    warnings.push(
      `${flagged.length} of ${rows.length} lines have problems — those lines will fail, the rest will still be created.`,
    );

  return {
    preview: { kind: "rows", rows },
    warnings,
    payloadArgs: { items },
  };
};

/* ── Proposal creation ───────────────────────────────────────────────────── */

export const ChatProposalService = {
  create: async (
    userId: string,
    type: T_ProposalType,
    rawArgs: Record<string, unknown>,
  ): Promise<T_ProposalDto> => {
    let payload: T_ProposalPayload;

    switch (type) {
      case "create_products": {
        const items = (rawArgs.items ?? []) as T_CreateProductItem[];
        if (!items.length) throw new ValidationError({ items: "No products given" });
        if (items.length > MAX_BULK_ITEMS)
          throw new ValidationError({ items: `At most ${MAX_BULK_ITEMS} products per proposal` });
        const built = await buildCreateProductsPreview(userId, items);
        payload = { args: built.payloadArgs, preview: built.preview, warnings: built.warnings };
        break;
      }

      case "create_category": {
        const args = rawArgs as { name: string; shortName?: string; active?: boolean };
        const existing = await prismaMain.category.findMany({
          where: { userId },
          select: { name: true, shortName: true },
        });
        const warnings: string[] = [];
        const shortName =
          args.shortName ??
          generateShortName(args.name, existing.map((row) => row.shortName), 3) ??
          "NEW";
        if (existing.some((row) => row.name.trim().toLowerCase() === args.name.trim().toLowerCase()))
          warnings.push("A category with this name already exists — confirm will fail.");
        payload = {
          args: { ...args, shortName },
          preview: {
            kind: "fields",
            fields: [
              { label: "Name", value: args.name },
              { label: "Short name", value: shortName },
              { label: "Active", value: show(args.active ?? true) },
            ],
          },
          warnings,
        };
        break;
      }

      case "update_product": {
        const args = rawArgs as { productId: string } & Record<string, unknown>;
        const existing = await ProductService.getById(args.productId, userId);
        const after: Record<string, unknown> = { ...existing };
        for (const field of ["name", "shortName", "categoryId", "discountType", "discount", "active"]) {
          if (args[field] !== undefined) after[field] = args[field];
        }
        const diffs = diffFields(
          existing as unknown as Record<string, unknown>,
          after,
          ["name", "shortName", "categoryId", "discountType", "discount", "active"],
        );
        if (!diffs.length) throw new ValidationError({ changes: "Nothing to change" });
        // Show the category by name, not by id.
        if (diffs.some((row) => row.field === "Category")) {
          const target = args.categoryId
            ? await CategoryService.getById(String(args.categoryId), userId)
            : null;
          const current = await CategoryService.getById(existing.categoryId, userId);
          for (const row of diffs)
            if (row.field === "Category") {
              row.from = current.name;
              row.to = target?.name ?? String(args.categoryId);
            }
        }
        payload = { args, preview: { kind: "diff", diffs }, warnings: [] };
        break;
      }

      case "update_category": {
        const args = rawArgs as { categoryId: string } & Record<string, unknown>;
        const existing = await CategoryService.getById(args.categoryId, userId);
        const after: Record<string, unknown> = { ...existing };
        for (const field of ["name", "shortName", "active"])
          if (args[field] !== undefined) after[field] = args[field];
        const diffs = diffFields(
          existing as unknown as Record<string, unknown>,
          after,
          ["name", "shortName", "active"],
        );
        if (!diffs.length) throw new ValidationError({ changes: "Nothing to change" });
        payload = { args, preview: { kind: "diff", diffs }, warnings: [] };
        break;
      }

      case "create_offer":
      case "update_offer": {
        const args = { ...rawArgs } as Record<string, unknown>;
        const warnings: string[] = [];
        const { productIds, unmatched } = await resolveProductIds(
          userId,
          args.productNames as string[] | undefined,
          args.productIds as string[] | undefined,
        );
        if (unmatched.length)
          warnings.push(`Products not found (skipped): ${unmatched.join(", ")}`);
        delete args.productNames;
        args.productIds = productIds;

        if (type === "create_offer") {
          payload = {
            args,
            preview: {
              kind: "fields",
              fields: [
                { label: "Name", value: String(args.name ?? "") },
                {
                  label: "Discount",
                  value:
                    args.discountType === "Percentage"
                      ? `${args.discountValue}% off`
                      : `${args.discountValue} off`,
                },
                { label: "Products", value: productIds.length ? `${productIds.length} selected` : "—" },
                { label: "Category", value: show(args.categoryId) },
                { label: "Runs", value: `${show(args.startDate)} → ${show(args.endDate)}` },
              ],
            },
            warnings,
          };
        } else {
          const existing = await OfferService.getById(String(args.offerId), userId);
          const after: Record<string, unknown> = { ...existing };
          for (const field of [
            "name",
            "description",
            "discountType",
            "discountValue",
            "categoryId",
            "active",
            "startDate",
            "endDate",
          ])
            if (args[field] !== undefined) after[field] = args[field];
          if (args.productIds !== undefined) after.productIds = productIds;

          const diffs = diffFields(
            existing as unknown as Record<string, unknown>,
            after,
            [
              "name",
              "description",
              "discountType",
              "discountValue",
              "categoryId",
              "active",
              "startDate",
              "endDate",
            ],
          );
          if (args.productIds !== undefined && existing.products.length !== productIds.length)
            diffs.push({
              field: "Products",
              from: `${existing.products.length} selected`,
              to: `${productIds.length} selected`,
            });
          if (!diffs.length) throw new ValidationError({ changes: "Nothing to change" });
          payload = { args, preview: { kind: "diff", diffs }, warnings };
        }
        break;
      }

      case "add_batch": {
        const args = rawArgs as { productId: string };
        const product = await ProductService.getById(args.productId, userId);
        payload = {
          args,
          preview: {
            kind: "fields",
            fields: [
              { label: "Product", value: product.name },
              { label: "Cost price", value: show(rawArgs.costPrice) },
              { label: "Selling price", value: show(rawArgs.price) },
              { label: "Quantity", value: show(rawArgs.quantity ?? 0) },
              { label: "Batch number", value: show(rawArgs.batchNumber ?? "auto") },
            ],
          },
          warnings: [],
        };
        break;
      }

      case "update_batch": {
        const args = rawArgs as { batchId: string } & Record<string, unknown>;
        const existing = await BatchService.getById(args.batchId, userId);
        const after: Record<string, unknown> = { ...existing };
        for (const field of ["batchNumber", "costPrice", "price", "quantity", "active"])
          if (args[field] !== undefined) after[field] = args[field];
        const diffs = diffFields(
          existing as unknown as Record<string, unknown>,
          after,
          ["batchNumber", "costPrice", "price", "quantity", "active"],
        );
        if (!diffs.length) throw new ValidationError({ changes: "Nothing to change" });
        payload = { args, preview: { kind: "diff", diffs }, warnings: [] };
        break;
      }

      default:
        throw new ValidationError({ type: "Unknown proposal type" });
    }

    const row = await prismaMain.chatProposal.create({
      data: {
        userId,
        type,
        payload: payload as unknown as Prisma.InputJsonValue,
        expiresAt: new Date(Date.now() + PROPOSAL_TTL_MS),
      },
    });
    return dto(row);
  },

  getById: async (userId: string, proposalId: string): Promise<T_ProposalDto> => {
    const proposal = await loadPending(userId, proposalId);
    return dto(proposal);
  },

  cancel: async (userId: string, proposalId: string): Promise<T_ProposalDto> => {
    const proposal = await loadPending(userId, proposalId);
    const updated = await prismaMain.chatProposal.update({
      where: { id: proposal.id },
      data: { status: "cancelled" },
    });
    return dto(updated);
  },

  /**
   * Execute a confirmed proposal. Everything is re-validated with the
   * module's own zod validator and run through the existing services —
   * chat code never writes to the business tables itself.
   *
   * Bulk types process every item independently: one bad row returns an
   * error for that row and never aborts the batch.
   */
  confirm: async (
    userId: string,
    proposalId: string,
  ): Promise<{ proposal: T_ProposalDto; results: T_ItemResult[] }> => {
    const proposal = await loadPending(userId, proposalId);
    const payload = proposal.payload as T_ProposalPayload;
    const args = payload.args;

    let results: T_ItemResult[];

    switch (proposal.type as T_ProposalType) {
      case "create_products": {
        const items = args.items as T_CreateProductItem[];
        results = [];
        for (let index = 0; index < items.length; index++) {
          const item = items[index];
          try {
            if (!item.category) throw new CustomError("No category given", 400);
            // Never guess: a row missing prices or quantity fails on its own
            // while the rest of the batch continues.
            if (item.costPrice === undefined)
              throw new CustomError("Missing cost price", 400);
            if (item.price === undefined)
              throw new CustomError("Missing selling price", 400);
            if (item.quantity === undefined)
              throw new CustomError("Missing quantity", 400);

            const entry = await resolveCategoryForConfirm(userId, item.category);
            if (entry.pendingCategory) {
              // First line creates it, later lines find it by name.
              const created = await CategoryService.create(entry.pendingCategory, userId);
              entry.categoryId = created.id;
            } else if (!entry.categoryId) {
              throw new CustomError(`Category not found: ${item.category}`, 400);
            }

            const input = validateProductCreate({
              name: item.name,
              shortName:
                (payload.preview as { kind: "rows"; rows: T_PreviewRow[] }).rows[index]
                  ?.shortName ?? "",
              categoryId: entry.categoryId!,
              discountType: item.discountType ?? null,
              discount: item.discount ?? null,
              active: item.active,
              batch: {
                costPrice: item.costPrice ?? 0,
                price: item.price ?? 0,
                quantity: item.quantity ?? 0,
              },
            });
            // costPrice/price of 0 only happen when the model left them out;
            // the validator rejects them, which is exactly the per-row error
            // we want (never guess prices).
            const product = await ProductService.create(input, userId);
            results.push({
              index: index + 1,
              name: item.name,
              ok: true,
              message: "Created",
              id: product.id,
            });
          } catch (error) {
            results.push({
              index: index + 1,
              name: item.name,
              ok: false,
              message: errorMessage(error),
            });
          }
        }
        break;
      }

      case "create_category": {
        const input = categoryCreateInputSchema.parse(args);
        try {
          const category = await CategoryService.create(input, userId);
          results = [{ index: 1, name: input.name, ok: true, message: "Created", id: category.id }];
        } catch (error) {
          results = [{ index: 1, name: input.name, ok: false, message: errorMessage(error) }];
        }
        break;
      }

      case "update_product": {
        const { productId, ...changes } = args as { productId: string } & Record<string, unknown>;
        const existing = await ProductService.getById(productId, userId);
        const input = validateProductUpdate({
          name: (changes.name as string) ?? existing.name,
          shortName: (changes.shortName as string) ?? existing.shortName,
          categoryId: (changes.categoryId as string) ?? existing.categoryId,
          discountType:
            changes.discountType !== undefined
              ? (changes.discountType as "Exact" | "Percentage" | null)
              : existing.discountType,
          discount:
            changes.discount !== undefined
              ? (changes.discount as number | null)
              : existing.discount,
          active: (changes.active as boolean | undefined) ?? existing.active,
        });
        const updated = await ProductService.update(productId, input, userId);
        const preview = (proposal.payload as T_ProposalPayload).preview;
        const diffs = preview.kind === "diff" ? preview.diffs : [];
        results = [
          {
            index: 1,
            name: updated.name,
            ok: true,
            message: diffs.length
              ? diffs.map((row) => `${row.field}: ${row.from} → ${row.to}`).join("; ")
              : "Updated",
            id: updated.id,
          },
        ];
        break;
      }

      case "update_category": {
        const { categoryId, ...changes } = args as { categoryId: string } & Record<string, unknown>;
        const existing = await CategoryService.getById(categoryId, userId);
        const input: T_CategoryCreateInput = categoryCreateInputSchema.parse({
          name: (changes.name as string) ?? existing.name,
          shortName: (changes.shortName as string) ?? existing.shortName,
          active: (changes.active as boolean | undefined) ?? existing.active,
        });
        const updated = await CategoryService.update(categoryId, input, userId);
        results = [
          { index: 1, name: updated.name, ok: true, message: "Updated", id: updated.id },
        ];
        break;
      }

      case "create_offer": {
        const input = offerCreateInputSchema.parse(args) as T_OfferCreateInput;
        try {
          const offer = await OfferService.create(input, userId);
          results = [{ index: 1, name: input.name, ok: true, message: "Created", id: offer.id }];
        } catch (error) {
          results = [{ index: 1, name: input.name, ok: false, message: errorMessage(error) }];
        }
        break;
      }

      case "update_offer": {
        const { offerId, ...changes } = args as { offerId: string } & Record<string, unknown>;
        const existing = await OfferService.getById(offerId, userId);
        // OfferService.update replaces product links wholesale: keep the
        // current ones unless the proposal explicitly sends a new set.
        const productIds =
          changes.productIds !== undefined
            ? (changes.productIds as string[])
            : existing.products.map((link) => link.product.id);
        const input = offerUpdateInputSchema.parse({
          name: (changes.name as string) ?? existing.name,
          description:
            changes.description !== undefined
              ? (changes.description as string | null)
              : existing.description,
          discountType: (changes.discountType as "Exact" | "Percentage") ?? existing.discountType,
          discountValue: (changes.discountValue as number) ?? existing.discountValue,
          categoryId:
            changes.categoryId !== undefined
              ? (changes.categoryId as string | null)
              : existing.categoryId,
          active: (changes.active as boolean | undefined) ?? existing.active,
          startDate: (changes.startDate as Date | string | undefined) ?? existing.startDate ?? undefined,
          endDate: (changes.endDate as Date | string | undefined) ?? existing.endDate ?? undefined,
          productIds,
        });
        const updated = await OfferService.update(offerId, input, userId);
        results = [
          { index: 1, name: updated.name, ok: true, message: "Updated", id: updated.id },
        ];
        break;
      }

      case "add_batch": {
        const input = batchCreateInputSchema.parse(args);
        const product = await ProductService.getById(input.productId, userId);
        try {
          const batch = await BatchService.create(input, userId);
          results = [
            { index: 1, name: `${product.name} batch`, ok: true, message: "Added", id: batch.id },
          ];
        } catch (error) {
          results = [
            { index: 1, name: `${product.name} batch`, ok: false, message: errorMessage(error) },
          ];
        }
        break;
      }

      case "update_batch": {
        const { batchId, ...changes } = args as { batchId: string } & Record<string, unknown>;
        const input = batchUpdateInputSchema.parse(changes);
        const existing = await BatchService.getById(batchId, userId);
        try {
          const batch = await BatchService.update(batchId, input, userId);
          const preview = (proposal.payload as T_ProposalPayload).preview;
          const diffs = preview.kind === "diff" ? preview.diffs : [];
          results = [
            {
              index: 1,
              name: `${existing.product.name} ${existing.batchNumber ?? ""}`.trim(),
              ok: true,
              message: diffs.length
                ? diffs.map((row) => `${row.field}: ${row.from} → ${row.to}`).join("; ")
                : "Updated",
              id: batch.id,
            },
          ];
        } catch (error) {
          results = [
            {
              index: 1,
              name: `${existing.product.name} ${existing.batchNumber ?? ""}`.trim(),
              ok: false,
              message: errorMessage(error),
            },
          ];
        }
        break;
      }

      default:
        throw new CustomError("Unknown proposal type", 400);
    }

    const updated = await prismaMain.chatProposal.update({
      where: { id: proposal.id },
      data: { status: "confirmed" },
    });

    return { proposal: dto(updated), results };
  },
};

/**
 * The category a bulk-create line points at. Existing categories are matched
 * by name (case-insensitive); otherwise a pending category input is returned
 * for the caller to create — the next line then finds it by name.
 */
const resolveCategoryForConfirm = async (
  userId: string,
  categoryName: string,
): Promise<{ categoryId?: string; pendingCategory?: T_CategoryCreateInput }> => {
  const existing = await prismaMain.category.findFirst({
    where: { userId, name: { equals: categoryName, mode: "insensitive" } },
    select: { id: true, name: true, shortName: true },
  });
  if (existing) return { categoryId: existing.id, pendingCategory: undefined };

  const shortName = generateShortName(categoryName, [], 3) ?? "NEW";
  return {
    categoryId: undefined,
    pendingCategory: { name: categoryName, shortName } as T_CategoryCreateInput,
  };
};

export const errorMessage = (error: unknown): string => {
  if (error instanceof ValidationError) {
    const first = Object.entries(error.fields)[0];
    return first ? `${first[0]}: ${first[1].join(", ")}` : error.message;
  }
  if (error instanceof CustomError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong";
};
