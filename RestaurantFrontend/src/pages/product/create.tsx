// components/product/create-product.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { type T_UseQueryError } from "@/types/common";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputWithSwitch } from "@/components/common/input-with-switch";

import PageHeader from "@/components/common/page-header";

import { createProduct } from "./service/service";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import { getAllCategories } from "../categories/service/service";
import { ProductSchema } from "./schema/schema";
import SelectCommand from "@/components/common/select-command";
import ProductVisualField from "./components/product-visual-field";

const CreateProduct = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();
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
    queryFn: () => getAllCategories({ limit: -1, page: 1 }),
  });

  const iconValue = useWatch({ control: form.control, name: "icon" });

  const categories = categoriesQuery.data?.data?.data ?? [];

  const createProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      toast.success("Item created.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCT_LIST] });
      navigate("/product");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      return toast.error(
        error.response?.data?.message ?? "Failed to create item.",
      );
    },
  });

  return (
    <div className="p-4 sm:p-5">
      <title>Create Item | Restaurant Management</title>
      <PageHeader
        title="Create Item"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Items", link: "/product" },
          { title: "Create", link: "/product/create" },
        ]}
      />

      <div className="sm:px-4 lg:px-8">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              // Mutual exclusion: the active picture mode decides which of the
              // two reaches the server, the other one is cleared.
              const picture =
                pictureMode === "image"
                  ? { image: data.image || null, icon: null }
                  : { image: null, icon: data.icon || null };
              createProductMutation.mutate({ ...data, ...picture });
            })}
          >
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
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
                    disabled={createProductMutation.isPending}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="mt-6 mb-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <Button
                type="button"
                variant="secondary"
                className="w-full sm:w-auto"
                disabled={createProductMutation.isPending}
                onClick={() => navigate("/product")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                loading={createProductMutation.isPending}
                disabled={
                  createProductMutation.isPending || categoriesQuery.isLoading
                }
              >
                Create
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default CreateProduct;
