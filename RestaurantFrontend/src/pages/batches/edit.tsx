// pages/batches/edit.tsx
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { type T_UseQueryError } from "@/types/common";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import NumberInput from "@/components/input-with-number";
import { InputWithSwitch } from "@/components/common/input-with-switch";
import PageHeader from "@/components/common/page-header";
import ScreenLoader from "@/components/ui/screen-loader";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import { getBatchById, updateBatch } from "./service/service";
import { batchUpdateInputSchema } from "./schema/schema";

const EditBatch = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const form = useForm({
    resolver: zodResolver(batchUpdateInputSchema),
    defaultValues: {
      batchNumber: "",
      costPrice: undefined,
      price: undefined,
      quantity: undefined, // type matches the schema; whatever the user types goes through zod + NumberInput
      active: true,
    },
  });

  const batchQuery = useQuery({
    queryKey: [QUERY_KEYS.BATCH, id],
    queryFn: () => getBatchById(id ?? ""),
    enabled: !!id,
  });

  useEffect(() => {
    if (batchQuery.isSuccess && batchQuery.data) {
      const b = batchQuery.data.data;
      form.reset({
        batchNumber: b.batchNumber,
        costPrice: b.costPrice,
        price: b.price,
        quantity: b.quantity,
        active: b.active,
      });
    }
  }, [batchQuery.data, batchQuery.isSuccess, form]);

  const updateBatchMutation = useMutation({
    mutationFn: updateBatch,
    onSuccess: () => {
      toast.success("Batch updated successfully.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.BATCHES_LIST] });
      return navigate("/batch");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      return toast.error(
        error.response?.data?.message ?? "Failed to update batch.",
      );
    },
  });

  if (batchQuery.isLoading) return <ScreenLoader />;

  return (
    <div className="p-5">
      <title>Edit Batch | Billing System</title>
      <PageHeader
        title="Edit Batch"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Batches", link: "/batch" },
          { title: "Edit", link: `/batch/${id}` },
        ]}
      />

      <div className="px-8">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              updateBatchMutation.mutate({ id: id ?? "", data });
            })}
          >
            <div className="grid sm:grid-cols-2 grid-rows-1 sm:gap-x-3 gap-y-3">
              <FormField
                control={form.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Eg: 20261013-01"
                        disabled={batchQuery.isLoading}
                        {...field}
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
                        disabled={batchQuery.isLoading}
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
                        disabled={batchQuery.isLoading}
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
                        placeholder="Eg: 100 (total units in this batch)"
                        disabled={batchQuery.isLoading}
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
                        value={field.value ?? true}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={batchQuery.isLoading}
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
                  disabled={updateBatchMutation.isPending}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                loading={updateBatchMutation.isPending}
                disabled={updateBatchMutation.isPending || batchQuery.isLoading}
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

export default EditBatch;
