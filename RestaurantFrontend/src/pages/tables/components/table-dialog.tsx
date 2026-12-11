import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import SelectCommand from "@/components/common/select-command";
import { QUERY_KEYS } from "@/lib/query-keys";
import type { T_UseQueryError } from "@/types/common";
import {
  createTable,
  updateTable,
  type T_DiningTable,
  type T_TableStatus,
} from "../service/service";

const tableSchema = z.object({
  number: z.coerce
    .number({ message: "Table number is required" })
    .int("Table number must be an integer")
    .positive("Table number must be a positive integer"),
  capacity: z.coerce
    .number({ message: "Capacity is required" })
    .int("Capacity must be an integer")
    .min(1, "Capacity must be at least 1")
    .max(200, "Capacity must be at most 200"),
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED"]),
});

type T_TableForm = z.input<typeof tableSchema>;

/**
 * Create / edit one dining table. `table` present = edit mode; the status
 * field only shows when the table has no active order (the server rejects
 * status changes otherwise anyway).
 */
const TableDialog = ({
  open,
  onOpenChange,
  table,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table?: T_DiningTable | null;
}) => {
  const qc = useQueryClient();
  const isEdit = !!table;

  const form = useForm<T_TableForm>({
    resolver: zodResolver(tableSchema),
    defaultValues: { number: 1, capacity: 4, status: "AVAILABLE" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      number: table?.number ?? 1,
      capacity: table?.capacity ?? 4,
      status: table?.status ?? "AVAILABLE",
    });
  }, [open, table, form]);

  const saveMutation = useMutation({
    mutationFn: (data: {
      number: number;
      capacity: number;
      status: T_TableStatus;
    }) =>
      isEdit
        ? updateTable({ id: table!.id, data })
        : createTable(data),
    onSuccess: () => {
      toast.success(isEdit ? "Table updated." : "Table created.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.TABLE_LIST] });
      onOpenChange(false);
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      toast.error(error.response?.data?.message ?? "Failed to save table.");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Table" : "New Table"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) =>
              saveMutation.mutate({
                number: Number(data.number),
                capacity: Number(data.capacity),
                status: data.status,
              }),
            )}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Table No.</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        placeholder="Eg: 1"
                        {...field}
                        value={Number(field.value) || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Seats</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        placeholder="Eg: 4"
                        {...field}
                        value={Number(field.value) || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {isEdit && !table?.activeOrder && (
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <FormControl>
                      <SelectCommand
                        options={[
                          { label: "Available", value: "AVAILABLE" },
                          { label: "Reserved", value: "RESERVED" },
                        ]}
                        value={field.value as string}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {isEdit ? "Save" : "Create"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default TableDialog;
