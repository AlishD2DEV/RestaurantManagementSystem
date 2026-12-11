import { useEffect, useRef } from "react";
import PageHeader from "@/components/common/page-header";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/form";
import SelectCommand from "@/components/common/select-command";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { batchCreateInputSchema } from "./schema/schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createBatch } from "./service/service";
import { toast } from "sonner";
import { mapFieldsOnError } from "@/lib/utils";
import { generateBatchNumber } from "@/lib/batch-number";
import type { AxiosError } from "axios";
import type { T_UseQueryError } from "@/types/common";
import { getAllProducts } from "../product/service/service";
import { Link, useNavigate, useSearchParams } from "react-router";
import { QUERY_KEYS } from "@/lib/query-keys";
import NumberInput from "@/components/input-with-number";
import { InputWithSwitch } from "@/components/common/input-with-switch";

const CreateBatch = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();

  // /batch/create?productId=... (set by the product create page)
  const [searchParams] = useSearchParams();
  const presetProductId = searchParams.get("productId") ?? "";

  // Once the user types their own batch number we stop overwriting it.
  const batchNumberEdited = useRef(false);

  const form = useForm({
    resolver: zodResolver(batchCreateInputSchema),
    defaultValues: {
      productId: presetProductId,
      batchNumber: "",
      active: true,
    },
  });

  const createBatchMutation = useMutation({
    mutationFn: createBatch,
    onSuccess: () => {
      toast.success("Batch created successfully.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.BATCHES_LIST] });
      return navigate("/batch");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      toast.error(error.response?.data?.message ?? "Failed to create batch.");
    },
  });

  const productQuery = useQuery({
    queryFn: () => getAllProducts({ limit: -1 }),
    queryKey: [QUERY_KEYS.PRODUCT_LIST],
  });

  const products = productQuery.data?.data?.data ?? [];

  const productId = form.watch("productId");
  const selectedProduct = products.find((p) => p.id === productId);
  const selectedId = selectedProduct?.id;
  const selectedShortName = selectedProduct?.shortName;

  // Whenever a product is selected (by the user, or preselected from the URL
  // once the product list has loaded) fill in the batch number.
  useEffect(() => {
    if (!selectedId || !selectedShortName || batchNumberEdited.current) return;
    form.setValue("batchNumber", generateBatchNumber(selectedShortName), {
      shouldValidate: true,
    });
  }, [selectedId, selectedShortName, form]);

  const handleProductChange = (id: string) => {
    form.setValue("productId", id, {
      shouldValidate: true,
    });
  };

  return (
    <div className="p-5">
      <PageHeader
        title="Create Batch"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Batches", link: "/batch" },
          { title: "Create", link: "/batch/create" },
        ]}
      />

      <div className="px-2">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              createBatchMutation.mutate(data);
            })}
            className="space-y-6"
          >
            <div className="grid sm:grid-cols-2 grid-rows-1 sm:gap-x-3 gap-y-3">
              <FormField
                control={form.control}
                name="productId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <FormControl>
                      <SelectCommand
                        {...field}
                        onChange={handleProductChange}
                        options={products.map((product) => ({
                          label: product.name,
                          value: product.id,
                        }))}
                        loading={productQuery.isLoading}
                        placeholder="Select a Product"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Auto-filled when you pick a product"
                        value={field.value}
                        onChange={(e) => {
                          batchNumberEdited.current = e.target.value !== "";
                          field.onChange(e);
                        }}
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
                      <NumberInput
                        placeholder="Eg: 120 (price you paid per unit)"
                        value={field.value as number}
                        onChange={field.onChange}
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
                      <NumberInput
                        placeholder="Eg: 150 (price you sell per unit)"
                        value={field.value as number}
                        onChange={field.onChange}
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
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <NumberInput
                        value={field.value as number}
                        onChange={field.onChange}
                        placeholder="Eg: 100 (units available, decimals OK)"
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

            <div className="flex justify-end items-center space-x-3 mb-5 mt-5">
              <Link to="/batch">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={createBatchMutation.isPending}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                loading={createBatchMutation.isPending}
                disabled={createBatchMutation.isPending}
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

export default CreateBatch;
