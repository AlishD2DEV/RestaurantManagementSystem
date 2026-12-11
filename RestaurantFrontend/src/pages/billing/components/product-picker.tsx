import { useEffect, useMemo, useState, useRef } from "react";
import type { RefObject } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { T_Categories } from "@/pages/categories/service/service";
import type { T_ProductsWithBatches } from "../types/types";
import ProductGrid from "./product-grid";

const CATEGORIES_PER_PAGE = 10;

type ProductPickerProps = {
  categories: T_Categories[];
  search: string;
  onSearchChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  isSearching: boolean;
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  products: T_ProductsWithBatches[];
  isProductsLoading: boolean;
  isProductsError: boolean;
  columnsClassName: string;
  cartProductIds: Set<string>;
  onAdd: (product: T_ProductsWithBatches) => void;
  headerActions?: React.ReactNode;
  className?: string;
};

const ProductPicker = ({
  categories,
  search,
  onSearchChange,
  searchInputRef,
  isSearching,
  selectedCategoryId,
  onSelectCategory,
  products,
  isProductsLoading,
  isProductsError,
  columnsClassName,
  cartProductIds,
  onAdd,
  headerActions,
  className,
}: ProductPickerProps) => {
  const [page, setPage] = useState(0);
  const productScrollRef = useRef<HTMLDivElement>(null);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(categories.length / CATEGORIES_PER_PAGE)),
    [categories.length],
  );
  const safePage = Math.min(page, totalPages - 1);

  // FIX 1: Page change / search / category select huda product grid top ma scroll
  useEffect(() => {
    productScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [safePage, selectedCategoryId, search, isSearching]);

  // FIX 2: Selected category visible hos vanera jump
  useEffect(() => {
    if (!selectedCategoryId || categories.length === 0) return;
    const idx = categories.findIndex((c) => c.id === selectedCategoryId);
    if (idx < 0) return;
    const neededPage = Math.floor(idx / CATEGORIES_PER_PAGE);
    if (neededPage !== page) {
      setPage(neededPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategoryId, categories]);

  // Page clamp
  useEffect(() => {
    if (page >= totalPages) setPage(totalPages - 1);
  }, [page, totalPages]);

  const visibleCategories = useMemo(() => {
    const start = safePage * CATEGORIES_PER_PAGE;
    return categories.slice(start, start + CATEGORIES_PER_PAGE);
  }, [categories, safePage]);

  const canPrev = safePage > 0;
  const canNext = safePage < totalPages - 1;

  const showCount = !isProductsLoading && !isProductsError;

  return (
    <Card
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-0 overflow-hidden rounded-xl border bg-card p-0 shadow-sm",
        className,
      )}
    >
      <div className="flex flex-col gap-0 border-b bg-card">
        <div className="flex flex-col gap-3 px-3 pb-3 pt-3 sm:px-4 sm:pt-4 lg:px-5">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative min-w-0 flex-1 lg:max-w-md">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                ref={searchInputRef}
                type="search"
                aria-label="Search products"
                className="h-10 rounded-lg bg-muted/40 pl-9 pr-9 shadow-none md:h-11 [&::-webkit-search-cancel-button]:hidden"
                placeholder="Search products by name or category"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            {showCount && (
              <p className="hidden shrink-0 text-sm text-muted-foreground tabular-nums lg:block">
                {products.length} products
              </p>
            )}
            {headerActions && (
              <div className="ml-auto shrink-0 [&>button]:h-10 md:[&>button]:h-11">
                {headerActions}
              </div>
            )}
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous categories"
              onClick={() => setPage(safePage - 1)}
              disabled={!canPrev || isSearching}
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border bg-background shadow-sm hover:bg-accent",
                (!canPrev || isSearching) && "pointer-events-none opacity-30",
              )}
            >
              <ChevronLeft className="size-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="flex flex-1 flex-wrap gap-2" role="tablist">
                {visibleCategories.map((category) => {
                  const active =
                    selectedCategoryId === category.id && !isSearching;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={isSearching}
                      onClick={() => onSelectCategory(category.id)}
                      className={cn(
                        "shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition-colors md:py-2",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground/80 hover:bg-muted",
                      )}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
              <div className="ml-auto hidden shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums sm:flex">
                <span>{safePage + 1}</span>
                <span>/</span>
                <span>{totalPages}</span>
              </div>
            </div>

            <button
              type="button"
              aria-label="Next categories"
              onClick={() => setPage(safePage + 1)}
              disabled={!canNext || isSearching}
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border bg-background shadow-sm hover:bg-accent",
                (!canNext || isSearching) && "pointer-events-none opacity-30",
              )}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={productScrollRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-muted/30 overscroll-contain scroll-smooth"
      >
        {isSearching && (
          <p className="shrink-0 border-b border-dashed px-3 py-2 text-xs text-muted-foreground">
            Showing results from all categories for “{search.trim()}”
          </p>
        )}
        <div className="p-3 sm:p-4 lg:p-5">
          <ProductGrid
            products={products}
            isLoading={isProductsLoading}
            isError={isProductsError}
            isSearching={isSearching}
            searchTerm={search}
            columnsClassName={columnsClassName}
            cartProductIds={cartProductIds}
            onAdd={onAdd}
          />
        </div>
      </div>
    </Card>
  );
};

export default ProductPicker;
