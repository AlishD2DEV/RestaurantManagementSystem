import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import { Badge } from "@/components/ui/badge";
import { QUERY_KEYS } from "@/lib/query-keys";
import { formatClock } from "@/hooks/use-elapsed";
import { getAllOrders, type T_Order, type T_OrderStatus } from "./service/service";

const STATUS_META: Record<
  T_OrderStatus,
  { label: string; className: string }
> = {
  OPEN: {
    label: "Open",
    className: "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  IN_PROGRESS: {
    label: "Preparing",
    className:
      "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  SERVED: {
    label: "Served",
    className:
      "border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  CLOSED: {
    label: "Closed",
    className:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
};

const STATUS_FILTERS: { label: string; value: T_OrderStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Active", value: "OPEN" },
  { label: "Preparing", value: "IN_PROGRESS" },
  { label: "Served", value: "SERVED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const TABLE_HEADS: T_TableHead<T_Order>[] = [
  { key: "orderNumber", headName: "Order", minWidth: 90 },
  { key: "table", headName: "Table", minWidth: 90 },
  { key: "items", headName: "Items", minWidth: 70 },
  { key: "waiter", headName: "Waiter", minWidth: 120 },
  { key: "status", headName: "Status", minWidth: 110 },
  { key: "total", headName: "Total", minWidth: 110 },
  { key: "timeline", headName: "Timeline", minWidth: 200 },
];

/**
 * Every order of the shop with its lifecycle times — the admin's running
 * record of who ordered what, when it was served and when it was paid.
 */
const Orders = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<T_OrderStatus | "ALL">("ALL");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.ORDER_LIST, status, page],
    queryFn: () =>
      getAllOrders({
        page,
        limit: 10,
        ...(status !== "ALL" ? { status } : {}),
      }),
    refetchInterval: 30000,
  });

  const orders: T_Order[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;

  const handleStatusFilter = useCallback(
    (value: T_OrderStatus | "ALL") => {
      setStatus(value);
      setPage(1);
    },
    [],
  );

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <title>Orders | Restaurant Management</title>
      <PageHeader
        title="Orders"
        description="Table orders with their full lifecycle timings."
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Orders", link: "/orders" },
        ]}
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleStatusFilter(filter.value)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                status === filter.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground/80 hover:bg-muted",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {isError && (
          <p className="mb-3 text-sm text-destructive">Failed to load orders</p>
        )}

        <GenericTable<T_Order>
          tableHeads={TABLE_HEADS}
          data={orders}
          renderRow={(order) => ({
            orderNumber: (
              <span className="font-medium tabular-nums">
                #{order.orderNumber}
              </span>
            ),
            table: (
              <span className="tabular-nums">Table {order.table.number}</span>
            ),
            items: (
              <span className="tabular-nums">{order.items.length}</span>
            ),
            waiter: (
              <span className="text-sm text-muted-foreground">
                {order.waiter?.username ?? "—"}
              </span>
            ),
            status: (
              <Badge
                variant="outline"
                className={cn("text-[11px]", STATUS_META[order.status].className)}
              >
                {STATUS_META[order.status].label}
              </Badge>
            ),
            total: (
              <span className="font-medium tabular-nums">
                Rs. {order.total.toLocaleString()}
              </span>
            ),
            timeline: (
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                <span>Ordered {formatClock(order.orderedAt)}</span>
                {order.startedAt && <span>→ {formatClock(order.startedAt)}</span>}
                {order.servedAt && <span>→ {formatClock(order.servedAt)}</span>}
                {order.paidAt && (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    💰 {formatClock(order.paidAt)}
                  </span>
                )}
                {order.status === "CANCELLED" && (
                  <span className="text-destructive">cancelled</span>
                )}
              </div>
            ),
          })}
          isLoading={isLoading}
          onEdit={(order) => `/order/${order.tableId}`}
          emptyTitle="No orders yet"
          emptyDescription="Orders appear here as soon as a table takes one."
          pagination={{ page, limit: 10, total, onPageChange: setPage }}
        />
      </div>
    </div>
  );
};

export default Orders;
