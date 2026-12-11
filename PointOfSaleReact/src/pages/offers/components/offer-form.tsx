import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import SelectCommand from "@/components/common/select-command";
import { Badge } from "@/components/ui/badge";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { T_OfferSchema } from "../schema/schema";

type T_CategoryOption = { id: string; name: string };
type T_ProductOption = { id: string; name: string; shortName?: string };

interface OfferFormProps {
  categories: T_CategoryOption[];
  products: T_ProductOption[];
  isCategoriesLoading?: boolean;
  isProductsLoading?: boolean;
}

/**
 * The offer form body, shared by the create and edit pages.
 *
 * An offer needs a target: either a category, a set of products, or both.
 * The product list doubles as the picker, so a small search box filters it
 * in place rather than opening a separate dialog.
 */
const OfferForm = ({
  categories,
  products,
  isCategoriesLoading,
  isProductsLoading,
}: OfferFormProps) => {
  const form = useFormContext<T_OfferSchema>();
  const [productSearch, setProductSearch] = useState("");

  const selectedProductIds = useWatch({
    control: form.control,
    name: "productIds",
  });

  const filteredProducts = products.filter((product) => {
    if (!productSearch) return true;
    const term = productSearch.toLowerCase();
    return (
      product.name.toLowerCase().includes(term) ||
      (product.shortName ?? "").toLowerCase().includes(term)
    );
  });

  const setSelectedProductIds = (ids: string[]) => {
    form.setValue("productIds", ids, { shouldDirty: true, shouldValidate: true });
  };

  const toggleProduct = (productId: string) => {
    const current = selectedProductIds ?? [];
    setSelectedProductIds(
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  };

  return (
    <div className="grid sm:grid-cols-2 grid-rows-1 sm:gap-x-3 gap-y-3">
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input placeholder="Eg: Summer Mega Sale" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Optional note shown on the offer"
                rows={2}
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="discountType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Discount Type</FormLabel>
            <FormControl>
              <select
                className="border-input h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs"
                {...field}
              >
                <option value="Percentage">Percentage</option>
                <option value="Exact">Exact (Rs.)</option>
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="discountValue"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Discount Value</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={0.01}
                step="0.01"
                placeholder="0.00"
                onChange={(e) =>
                  field.onChange(
                    e.target.value === "" ? undefined : Number(e.target.value),
                  )
                }
                value={field.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="categoryId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Category</FormLabel>
            <FormControl>
              <SelectCommand
                value={field.value ?? ""}
                onChange={(value) =>
                  field.onChange(value === "" ? undefined : value)
                }
                options={categories.map((category) => ({
                  label: category.name,
                  value: category.id,
                }))}
                loading={isCategoriesLoading}
                placeholder="Select a category"
                withClear
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="active"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Status</FormLabel>
            <FormControl>
              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3">
                <Checkbox
                  checked={field.value ?? false}
                  onCheckedChange={(checked) => field.onChange(!!checked)}
                />
                <span className="text-sm">
                  {field.value ? "Active" : "Inactive"}
                </span>
              </label>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="startDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Start Date</FormLabel>
            <FormControl>
              <DatePicker
                placeholder="Select start date (YYYY-MM-DD)"
                value={field.value ?? ""}
                onChange={(date) => field.onChange(date ?? "")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="endDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>End Date</FormLabel>
            <FormControl>
              <DatePicker
                placeholder="Select end date (YYYY-MM-DD)"
                value={field.value ?? ""}
                onChange={(date) => field.onChange(date ?? "")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="productIds"
        render={() => (
          <div className="sm:col-span-2">
            <FormLabel>Apply To Products</FormLabel>
            <div className="mt-1 rounded-md border">
              <div className="flex items-center gap-2 border-b px-3">
                <Search className="size-4 text-muted-foreground" />
                <input
                  className="h-9 w-full bg-transparent text-sm outline-none"
                  placeholder="Search products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>

              {isProductsLoading ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  Loading products...
                </p>
              ) : filteredProducts.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  No products found.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto">
                  {filteredProducts.map((product) => {
                    const isSelected = (selectedProductIds ?? []).includes(
                      product.id,
                    );
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => toggleProduct(product.id)}
                        className={cn(
                          "flex w-full items-center gap-3 border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-accent",
                          isSelected && "bg-accent/60",
                        )}
                      >
                        <Checkbox checked={isSelected} tabIndex={-1} />
                        <span className="flex-1 truncate">{product.name}</span>
                        {product.shortName && (
                          <span className="text-xs text-muted-foreground">
                            {product.shortName}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {(selectedProductIds ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1 border-t p-2">
                  {(selectedProductIds ?? []).map((productId) => {
                    const product = products.find((p) => p.id === productId);
                    return (
                      <Badge key={productId} variant="secondary" className="gap-1">
                        {product?.name ?? productId}
                        <X
                          className="size-3 cursor-pointer"
                          onClick={() => toggleProduct(productId)}
                        />
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>
            <FormMessage />
          </div>
        )}
      />
    </div>
  );
};

export default OfferForm;
