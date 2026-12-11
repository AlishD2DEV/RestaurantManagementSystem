import "dotenv/config"; // must come first so env vars are loaded before anything else
import { prismaMain } from "@/lib/prismaClient";
import { CategoryService } from "@/modules/categories/service";
import { ProductService } from "@/modules/product/service";
import { BatchService } from "@/modules/batch/service";
import { validateCategoryCreate } from "@/modules/categories/validator";
import { validateProductCreate } from "@/modules/product/validator";
import { validateBatchCreate } from "@/modules/batch/validator";

/**
 * Dummy shop data for demos and chatbot testing: 5 categories, 20 products
 * and ~60 batches, with a few deliberately low-stock / out-of-stock items
 * and two discounted ones.
 *
 * Safe to re-run: existing category and product names are skipped, so no
 * duplicate rows are ever created.
 *
 *   pnpm seed:dummy
 */
const CATEGORIES = [
  { name: "Beverages", shortName: "BEV" },
  { name: "Snacks", shortName: "SNK" },
  { name: "Bakery", shortName: "BKY" },
  { name: "Household", shortName: "HHD" },
  { name: "Stationery", shortName: "STN" },
] as const;

type T_SeedProduct = {
  name: string;
  shortName: string;
  category: string;
  cost: number;
  price: number;
  quantity: number;
  /** Extra batches stacked on top of the product's first batch. */
  extraBatches: number;
  discountType?: "Exact" | "Percentage";
  discount?: number;
};

const PRODUCTS: T_SeedProduct[] = [
  // Beverages
  { name: "Apple Nectar 1L", shortName: "APNCT", category: "Beverages", cost: 60, price: 90, quantity: 40, extraBatches: 2 },
  { name: "Mango Juice 1L", shortName: "MNGJ", category: "Beverages", cost: 70, price: 100, quantity: 32, extraBatches: 2 },
  { name: "Cola 500ml", shortName: "COLA", category: "Beverages", cost: 40, price: 65, quantity: 4, extraBatches: 1 },
  { name: "Mineral Water 1L", shortName: "WTR", category: "Beverages", cost: 15, price: 30, quantity: 120, extraBatches: 2 },
  // Snacks
  { name: "Banana Chips 200g", shortName: "BNCHP", category: "Snacks", cost: 45, price: 75, quantity: 50, extraBatches: 2, discountType: "Percentage", discount: 10 },
  { name: "Potato Chips 150g", shortName: "PCHPS", category: "Snacks", cost: 35, price: 60, quantity: 60, extraBatches: 2 },
  { name: "Salted Peanuts 250g", shortName: "PNTS", category: "Snacks", cost: 55, price: 85, quantity: 3, extraBatches: 1 },
  { name: "Chocolate Bar 50g", shortName: "CHOC", category: "Snacks", cost: 30, price: 55, quantity: 80, extraBatches: 2 },
  // Bakery
  { name: "White Bread Loaf", shortName: "BRD", category: "Bakery", cost: 25, price: 45, quantity: 12, extraBatches: 1 },
  { name: "Butter Croissant", shortName: "CRSNT", category: "Bakery", cost: 20, price: 40, quantity: 0, extraBatches: 1 },
  { name: "Chocolate Muffin", shortName: "MUFN", category: "Bakery", cost: 15, price: 30, quantity: 18, extraBatches: 2 },
  { name: "Sugar Biscuit 500g", shortName: "BSCT", category: "Bakery", cost: 60, price: 95, quantity: 25, extraBatches: 2 },
  // Household
  { name: "Dish Soap 500ml", shortName: "DSHP", category: "Household", cost: 70, price: 110, quantity: 22, extraBatches: 2, discountType: "Exact", discount: 20 },
  { name: "Laundry Powder 1kg", shortName: "LNDR", category: "Household", cost: 140, price: 210, quantity: 15, extraBatches: 2 },
  { name: "Toilet Cleaner 1L", shortName: "TCLN", category: "Household", cost: 90, price: 140, quantity: 5, extraBatches: 1 },
  { name: "Trash Bags 50pcs", shortName: "TRSH", category: "Household", cost: 80, price: 125, quantity: 30, extraBatches: 2 },
  // Stationery
  { name: "Ball Pen Blue", shortName: "PEN", category: "Stationery", cost: 8, price: 15, quantity: 200, extraBatches: 2 },
  { name: "A4 Notebook", shortName: "NOTE", category: "Stationery", cost: 45, price: 75, quantity: 60, extraBatches: 2 },
  { name: "Wooden Pencil", shortName: "PNC", category: "Stationery", cost: 5, price: 10, quantity: 300, extraBatches: 2 },
  { name: "Stapler Small", shortName: "STPLR", category: "Stationery", cost: 60, price: 100, quantity: 8, extraBatches: 1 },
];

/** Every extra batch is a little dearer than the one before it. */
const extraBatchAt = (product: T_SeedProduct, index: number) => {
  const markup = 1 + index * 0.04;
  return {
    costPrice: Math.round(product.cost * markup * 100) / 100,
    price: Math.round(product.price * markup * 100) / 100,
    // Low / out-of-stock products keep their target stock: their older
    // batches are sold through (quantity 0), so they stay low on purpose.
    quantity: product.quantity <= 5 ? 0 : 10 + index * 5,
  };
};

export async function seedDummyShop() {
  // No NODE_ENV guard: this app runs with NODE_ENV=production in .env (the
  // server serves the built React app), and the seed is idempotent — it only
  // ever inserts rows whose names don't exist yet.
  const email = (process.env.SEED_USER_EMAIL ?? "demo@possify.test").trim().toLowerCase();
  const user = await prismaMain.user.findFirst({
    where: { OR: [{ email }, { username: email }] },
  });
  if (!user) {
    console.log(`Dummy shop seed skipped (no user matching ${email}).`);
    return;
  }
  const userId = user.id;

  let categoriesCreated = 0;
  let productsCreated = 0;
  let batchesCreated = 0;
  let skipped = 0;

  try {
    // --- categories -----------------------------------------------------
    const categoryIds = new Map<string, string>();
    for (const category of CATEGORIES) {
      const existing = await CategoryService.getByName(category.name, userId);
      if (existing) {
        categoryIds.set(category.name, existing.id);
        skipped++;
        continue;
      }
      const created = await CategoryService.create(
        validateCategoryCreate({ ...category, active: true }),
        userId,
      );
      categoryIds.set(category.name, created.id);
      categoriesCreated++;
    }

    // --- products (each one arrives with its first batch) ---------------
    for (const product of PRODUCTS) {
      const existing = await ProductService.getByName(product.name, userId);
      let productId: string;

      if (existing) {
        productId = existing.id;
        skipped++;
        continue;
      }

      const created = await ProductService.create(
        validateProductCreate({
          name: product.name,
          shortName: product.shortName,
          categoryId: categoryIds.get(product.category)!,
          discountType: product.discountType ?? null,
          discount: product.discount ?? null,
          batch: {
            costPrice: product.cost,
            price: product.price,
            quantity: product.quantity,
          },
        }),
        userId,
      );
      productId = created.id;
      productsCreated++;
      batchesCreated++; // the first batch was created with the product

      // --- extra batches (stock history the chatbot can talk about) -----
      for (let i = 0; i < product.extraBatches; i++) {
        await BatchService.create(
          validateBatchCreate({
            productId,
            ...extraBatchAt(product, i),
          }),
          userId,
        );
        batchesCreated++;
      }
    }

    console.log(
      `Dummy shop seed done — categories: +${categoriesCreated}, products: +${productsCreated}, batches: +${batchesCreated}` +
        (skipped ? ` (${skipped} rows already existed, skipped)` : ""),
    );
  } catch (error) {
    console.error("Error seeding dummy shop:", error);
    process.exitCode = 1;
  } finally {
    await prismaMain.$disconnect();
  }
}

// Only run when executed directly (`pnpm seed:dummy`), not when imported.
const isDirectRun =
  process.argv[1] !== undefined && process.argv[1].includes("seed-dummy-shop");
if (isDirectRun) {
  void seedDummyShop();
}
