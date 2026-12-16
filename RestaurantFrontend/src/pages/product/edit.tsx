// components/product/edit-product.tsx
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { type T_UseQueryError } from "@/types/common";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputWithSwitch } from "@/components/common/input-with-switch";

import PageHeader from "@/components/common/page-header";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import { getAllCategories } from "../categories/service/service";
import { getProductById, updateProduct } from "./service/service";
import { ProductSchema } from "./schema/schema";
import ScreenLoader from "@/components/ui/screen-loader";
import SelectCommand from "@/components/common/select-command";
import ProductVisualField from "./components/product-visual-field";

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const hasInitialized = useRef(false);
  // Image or icon — only the active one is sent, the other goes as null.
  const [pictureMode, setPictureMode] = useState<"image" | "icon">("image");

  const form = useForm({
    resolver: zodResolver(ProductSchema),
    defaultValues: {
      name: "",
      shortName: "",
      categoryId: "",
      price: 0,
      costPrice: 0,
      quantity: 0,
      image: "",
      icon: "",
      active: true,
    },
  });

  const categoriesQuery = useQuery({
    queryKey: [QUERY_KEYS.CATEGORY_LIST],
    queryFn: () => getAllCategories({ limit: -1 }),
  });

  const iconValue = useWatch({ control: form.control, name: "icon" });

  const categories = categoriesQuery.data?.data?.data ?? [];
  const productQuery = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT, id],
    queryFn: () => getProductById(id ?? ""),
    enabled: !!id && categoriesQuery.isSuccess,
  });

  // FIX: Only reset form ONCE on first load, never overwrite dirty values (image upload)
  useEffect(() => {
    if (
      productQuery.isSuccess &&
      productQuery.data &&
      !hasInitialized.current
    ) {
      const p = productQuery.data.data;
      form.reset({
        name: p.name,
        shortName: p.shortName,
        categoryId: p.categoryId,
        price: p.price,
        costPrice: p.costPrice,
        quantity: p.quantity,
        image: p.image ?? "",
        icon: p.icon ?? "",
        active: p.active,
      });
      // Open on whichever picture the product actually has.
      setPictureMode(p.icon && !p.image ? "icon" : "image");
      hasInitialized.current = true;
    }
  }, [productQuery.isSuccess, productQuery.data, form]);

  // Reset the guard when id changes
  useEffect(() => {
    hasInitialized.current = false;
  }, [id]);

  const updateProductMutation = useMutation({
    mutationFn: updateProduct,
    onSuccess: () => {
      toast.success("Item updated successfully.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT_LIST] });
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT, id] });
      return navigate("/product");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      return toast.error(
        error.response?.data?.message ?? "Failed to update item.",
      );
    },
  });

  if (productQuery.isLoading || categoriesQuery.isLoading)
    return <ScreenLoader />;

  return (
    <div className="p-5">
      <title>Edit Item | Restaurant Management</title>
      <PageHeader
        title="Edit Item"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Items", link: "/product" },
          { title: "Edit", link: `/product/${id}` },
        ]}
      />

      <div className="px-8">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              // Mutual exclusion: the active picture mode decides which of the
              // two reaches the server, the other one is cleared.
              const picture =
                pictureMode === "image"
                  ? { image: data.image || null, icon: null }
                  : { image: null, icon: data.icon || null };
              updateProductMutation.mutate({
                id: id ?? "",
                data: { ...data, ...picture },
              });
            })}
          >
            <div className="grid sm:grid-cols-2 grid-rows-1 sm:gap-x-3 gap-y-3">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Eg: Current Noodles" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="shortName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Short Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Eg: CRN" {...field} />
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
                        value={field.value}
                        onChange={field.onChange}
                        options={categories.map((cat) => ({
                          label: cat.name,
                          value: cat.id,
                        }))}
                        loading={categoriesQuery.isLoading}
                        placeholder="Select a category"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selling Price</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Eg: 120"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? 0 : Number(e.target.value),
                          )
                        }
                        onBlur={field.onBlur}
                        name={field.name}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="costPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cost Price</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Eg: 80"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? 0 : Number(e.target.value),
                          )
                        }
                        onBlur={field.onBlur}
                        name={field.name}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock Quantity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Eg: 20"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? 0 : Number(e.target.value),
                          )
                        }
                        onBlur={field.onBlur}
                        name={field.name}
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
                      <InputWithSwitch
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        labels={{ on: "Active", off: "Inactive" }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="image"
              render={({ field }) => (
                <FormItem className="mt-5 flex flex-col">
                  <FormLabel>Picture</FormLabel>
                  <ProductVisualField
                    mode={pictureMode}
                    onModeChange={setPictureMode}
                    image={field.value}
                    icon={iconValue}
                    onImageChange={field.onChange}
                    onIconChange={(value) =>
                      form.setValue("icon", value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    disabled={updateProductMutation.isPending}
                  />
                  {pictureMode === "image" && (
                    <p className="text-xs text-muted-foreground">
                      Uploading a new image will automatically delete the old
                      one after you save.
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end items-center space-x-3 mb-5 mt-5">
              <Link to="/product">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updateProductMutation.isPending}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                loading={updateProductMutation.isPending}
                disabled={
                  updateProductMutation.isPending || categoriesQuery.isLoading
                }
              >
                Update
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default EditProduct;
