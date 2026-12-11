import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { PlusIcon, UserRoundIcon } from "lucide-react";
import { toast } from "sonner";
import z from "zod";

import PageHeader from "@/components/common/page-header";
import ConfirmDeleteDialog from "@/components/dialog/delete-dialog";
import { Badge } from "@/components/ui/badge";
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
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import type { T_UseQueryError } from "@/types/common";
import {
  createStaff,
  getAllStaff,
  removeStaff,
  type T_StaffMember,
} from "./service/service";

const staffSchema = z.object({
  username: z
    .string({ message: "Username is required" })
    .min(3, "Username must be at least 3 characters"),
  email: z
    .string({ message: "Email is required" })
    .email("Invalid email address"),
  password: z
    .string({ message: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
});

type T_StaffForm = z.input<typeof staffSchema>;

/** Admin-only waiter management: create logins for the floor staff. */
const Staff = () => {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.STAFF_LIST],
    queryFn: getAllStaff,
  });

  const staff: T_StaffMember[] = result?.data ?? [];

  const form = useForm<T_StaffForm>({
    resolver: zodResolver(staffSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  const createMutation = useMutation({
    mutationFn: createStaff,
    onSuccess: () => {
      toast.success("Waiter added.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.STAFF_LIST] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      toast.error(error.response?.data?.message ?? "Failed to add waiter.");
    },
  });

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <title>Staff | Restaurant Management</title>
      <PageHeader
        title="Staff"
        description="Waiters who can log in and take orders on the floor."
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Staff", link: "/staff" },
        ]}
        actions={
          <Button type="button" size="sm" onClick={() => setDialogOpen(true)}>
            <PlusIcon className="size-4" />
            Add Waiter
          </Button>
        }
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">Failed to load staff</p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border bg-muted/40"
              />
            ))}
          </div>
        ) : staff.length === 0 ? (
          <div className="grid flex-1 place-items-center rounded-xl border border-dashed py-16">
            <div className="text-center">
              <UserRoundIcon className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">No waiters yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add a waiter so they can log in and take table orders.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-3"
                onClick={() => setDialogOpen(true)}
              >
                <PlusIcon className="size-4" />
                Add Waiter
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-sm"
              >
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <UserRoundIcon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{member.username}</p>
                    <Badge variant="secondary" className="text-[11px]">
                      Waiter
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {member._count?.waiterOrders ?? 0} active order
                    {(member._count?.waiterOrders ?? 0) === 1 ? "" : "s"}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  aria-label={`Remove ${member.username}`}
                  onClick={() => setDeletingId(member.id)}
                >
                  ✕
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Waiter</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((data) =>
                createMutation.mutate({
                  username: data.username,
                  email: data.email,
                  password: data.password,
                }),
              )}
              className="space-y-3"
            >
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input placeholder="Eg: ram" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="ram@restaurant.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="At least 6 characters"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={createMutation.isPending}>
                  Add Waiter
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId("")}
        itemId={deletingId}
        onDelete={removeStaff}
        queryKeysToInvalidate={[[QUERY_KEYS.STAFF_LIST]]}
        itemName="waiter"
        description="They will no longer be able to log in. Their past orders stay on record."
      />
    </div>
  );
};

export default Staff;
