import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChefHatIcon,
  CircleDollarSignIcon,
  Clock3Icon,
  OctagonXIcon,
  PlayIcon,
  ShoppingBasketIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ProductThumb from "@/pages/billing/components/product-thumb";
import ProductPicker from "@/pages/billing/components/product-picker";
import ConfirmDeleteDialog from "@/components/dialog/delete-dialog";
import { BillReceiptDialog } from "@/components/dialog/bill-receipt-dialog";
import type { T_BillData } from "@/pages/billing/types/types";
import { QUERY_KEYS } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { formatClock, useElapsed } from "@/hooks/use-elapsed";
import { useOrderCart } from "./hooks/use-order";
import PayDialog from "./components/pay-dialog";
import {
  getTableOrder,
  updateOrderStatus,
  type T_Order,
  type T_OrderStatusAction,
} from "./service/service";

const STATUS_META: Record<
  T_Order["status"],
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

type T_StatusAction = {
  status: T_OrderStatusAction;
  label: string;
  icon: typeof PlayIcon;
  variant?: "primary" | "outline" | "destructive" | "secondary";
};

/** What can happen to this order right now (the lifecycle flow). */
const statusActions = (order: T_Order): T_StatusAction[] => {
  if (order.status === "OPEN")
    return [
      { status: "IN_PROGRESS", label: "Start Order", icon: PlayIcon },
      {
        status: "CANCELLED",
        label: "Cancel",
        icon: OctagonXIcon,
        variant: "destructive",
      },
    ];
  if (order.status === "IN_PROGRESS")
    return [
      { status: "SERVED", label: "Mark Served", icon: CheckIcon },
      {
        status: "CANCELLED",
        label: "Cancel",
        icon: OctagonXIcon,
        variant: "destructive",
      },
    ];
  if (order.status === "SERVED")
    return [
      { status: "CLOSED", label: "Close Table", icon: CheckIcon },
    ];
  return [];
};

const ORDER_QUERY_KEYS = [
  [QUERY_KEYS.ORDER],
  [QUERY_KEYS.ORDER_LIST],
  [QUERY_KEYS.TABLE_LIST],
  [QUERY_KEYS.PRODUCT_LIST],
];

/**
 * The order screen for one table: the shared item picker on the left,
 * the table's open order + the staged cart on the right, and the status /
 * payment actions along the top. Every transition stamps its time server-side.
 */
const TableOrder = () => {
  const { tableId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const autoPayOpened = useRef(false);

  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [receipt, setReceipt] = useState<T_BillData | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.ORDER, "table", tableId],
    queryFn: () => getTableOrder(tableId),
    enabled: !!tableId,
    refetchInterval: 15000,
  });

  const table = data?.data?.table;
  const order = data?.data?.order ?? null;

  const cart = useOrderCart({ tableId, orderId: order?.id });

  const statusMutation = useMutation({
    mutationFn: (status: T_OrderStatusAction) =>
      updateOrderStatus({ id: order!.id, status }),
    onSuccess: () => {
      ORDER_QUERY_KEYS.forEach((queryKey) =>
        qc.invalidateQueries({ queryKey }),
      );
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast.error(error.response?.data?.message ?? "Failed to update order.");
    },
  });

  const elapsed = useElapsed(order?.orderedAt);

  const canPayFromQuery =
    !!order &&
    !order.paidAt &&
    order.status !== "CANCELLED" &&
    order.items.length > 0;

  // Bill Table opens /order/:tableId?pay=1 — pop the Pay dialog once the
  // order is loaded and actually payable.
  useEffect(() => {
    if (
      searchParams.get("pay") === "1" &&
      canPayFromQuery &&
      !autoPayOpened.current
    ) {
      autoPayOpened.current = true;
      setPayOpen(true);
    }
  }, [searchParams, canPayFromQuery]);

  useEffect(() => {
    autoPayOpened.current = false;
  }, [tableId]);

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-col gap-3 p-3 h-[calc(100dvh-65px)]">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_400px]">
          <Skeleton className="min-h-0 w-full rounded-xl" />
          <Skeleton className="min-h-0 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !table) {
    return (
      <div className="grid flex-1 place-items-center p-6">
        <div className="text-center">
          <p className="text-sm font-medium">Table not found</p>
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => navigate("/take-order")}
          >
            Back to take order
          </Button>
        </div>
      </div>
    );
  }

  const meta = order ? STATUS_META[order.status] : null;
  const canAddItems =
    !order || order.status === "OPEN" || order.status === "IN_PROGRESS";
  const canPay =
    !!order &&
    !order.paidAt &&
    order.status !== "CANCELLED" &&
    order.items.length > 0;
  const actions = order ? statusActions(order) : [];

  const handleAction = (action: T_StatusAction) => {
    if (action.status === "CANCELLED") {
      setCancelOpen(true);
      return;
    }
    statusMutation.mutate(action.status);
  };

  return (
    <div className="flex min-h-0 flex-col gap-3 p-3 h-[calc(100dvh-65px)]">
      <title>Table {table.number} | Restaurant Management</title>

      {/* ── Order header ── */}
      <Card className="flex shrink-0 flex-wrap items-center gap-3 px-4 py-3 shadow-sm">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Back to take order"
          onClick={() => navigate("/take-order")}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">Table {table.number}</h1>
            {meta && (
              <Badge
                variant="outline"
                className={cn("text-[11px]", meta.className)}
              >
                {meta.label}
              </Badge>
            )}
            {order?.bill && (
              <Badge variant="outline" className="text-[11px]">
                BILL-{String(order.bill.billNumber).padStart(4, "0")}
              </Badge>
            )}
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {order ? (
              <>
                <span className="font-medium tabular-nums">
                  #{order.orderNumber}
                </span>
                <span className="flex items-center gap-1 tabular-nums">
                  <Clock3Icon className="size-3" />
                  {elapsed}
                </span>
                <span>
                  Ordered {formatClock(order.orderedAt)}
                  {order.startedAt &&
                    ` · Started ${formatClock(order.startedAt)}`}
                  {order.servedAt &&
                    ` · Served ${formatClock(order.servedAt)}`}
                  {order.paidAt && ` · Paid ${formatClock(order.paidAt)}`}
                </span>
                {order.waiter && <span>Waiter: {order.waiter.username}</span>}
              </>
            ) : (
              <span>No active order — pick items to start one</span>
            )}
          </p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {order && (
            <span className="text-sm font-semibold tabular-nums">
              Rs. {order.total.toLocaleString()}
            </span>
          )}
          {actions.map((action) => (
            <Button
              key={action.status}
              type="button"
              size="sm"
              variant={action.variant ?? "primary"}
              disabled={statusMutation.isPending}
              onClick={() => handleAction(action)}
            >
              <action.icon className="size-3.5" />
              {action.label}
            </Button>
          ))}
          {canPay && (
            <Button type="button" size="sm" onClick={() => setPayOpen(true)}>
              <CircleDollarSignIcon className="size-3.5" />
              Pay
            </Button>
          )}
        </div>
      </Card>

      {/* ── Picker + order panel ── */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_400px]">
        <ProductPicker
          categories={cart.categories}
          search={cart.search}
          onSearchChange={cart.setSearch}
          searchInputRef={cart.searchInputRef}
          isSearching={cart.isSearching}
          selectedCategoryId={cart.currentSelectedCategory}
          onSelectCategory={cart.setSelectedCategoryId}
          products={cart.products}
          isProductsLoading={cart.isProductsLoading}
          isProductsError={cart.isProductsError}
          columnsClassName="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
          cartProductIds={cart.cartProductIds}
          onAdd={cart.handleAddProduct}
        />

        <Card className="flex min-h-0 flex-col overflow-hidden shadow-sm">
          {/* Server-side order items */}
          <div className="shrink-0 border-b px-3 py-2.5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <ShoppingBasketIcon className="size-4" />
                {order ? `Order #${order.orderNumber}` : "On the order"}
              </h2>
              {order && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {order.items.length} item{order.items.length === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
            {!order || order.items.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                {order
                  ? "No items yet — add some from the picker."
                  : "Nothing on this table yet. Staged items appear below."}
              </p>
            ) : (
              <ul className="space-y-2">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-lg border bg-card p-2"
                  >
                    <ProductThumb
                      src={item.product.image}
                      icon={item.product.icon}
                      alt={item.product.name}
                      className="size-10 rounded-md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {item.quantity} × Rs. {item.unitPrice.toLocaleString()}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      Rs. {item.total.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Local cart: items waiting to be sent to the order */}
          <div className="shrink-0 border-t bg-muted/30 px-3 py-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Ready to add
                {cart.itemCount > 0 && (
                  <Badge variant="secondary" className="ml-2 tabular-nums">
                    {cart.itemCount}
                  </Badge>
                )}
              </h3>
              {cart.cartItems.length > 0 && (
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-foreground"
                  onClick={cart.clearCart}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="min-h-0 max-h-[38%] shrink-0 overflow-y-auto px-3 py-2">
            {cart.cartItems.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Tap products to stage them here.
              </p>
            ) : (
              <ul className="space-y-2">
                {cart.cartItems.map((item) => (
                  <li
                    key={item.productId}
                    className="flex items-center gap-2 rounded-lg border bg-card p-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Rs. {item.price.toLocaleString()}
                        {item.offerName ? ` · ${item.offerName}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="size-6"
                        aria-label={`Decrease ${item.productName}`}
                        onClick={() => cart.decreaseItem(item.productId)}
                      >
                        −
                      </Button>
                      <span className="min-w-5 text-center text-sm tabular-nums">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="size-6"
                        aria-label={`Increase ${item.productName}`}
                        onClick={() => cart.increaseItem(item.productId)}
                      >
                        +
                      </Button>
                    </div>
                    <span className="w-20 text-right text-sm font-semibold tabular-nums">
                      Rs. {(item.total ?? 0).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="shrink-0 space-y-2 border-t px-3 py-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Staged total</span>
              <span className="font-semibold tabular-nums">
                Rs. {cart.subtotal.toLocaleString()}
              </span>
            </div>
            <Button
              type="button"
              className="w-full"
              disabled={!canAddItems || cart.cartItems.length === 0}
              loading={cart.isAddingToOrder}
              onClick={cart.handleAddToOrder}
            >
              <ChefHatIcon className="size-4" />
              {order ? "Add to Order" : "Start Order"}
            </Button>
            {!canAddItems && order && (
              <p className="text-center text-[11px] text-muted-foreground">
                This order is {STATUS_META[order.status].label.toLowerCase()} —
                no more items can be added.
              </p>
            )}
          </div>
        </Card>
      </div>

      {order && (
        <>
          <PayDialog
            open={payOpen}
            onOpenChange={setPayOpen}
            orderId={order.id}
            total={order.total}
            onPaid={(bill) => setReceipt(bill)}
          />
          <ConfirmDeleteDialog
            open={cancelOpen}
            onOpenChange={setCancelOpen}
            itemId={order.id}
            onDelete={async (id) => {
              const res = await updateOrderStatus({ id, status: "CANCELLED" });
              return {
                success: res.success,
                status: res.code,
                message: res.message,
                data: res.data,
              };
            }}
            title="Cancel Order"
            description={`Order #${order.orderNumber} will be cancelled and its stock returned. This cannot be undone.`}
            itemName="order"
            queryKeysToInvalidate={ORDER_QUERY_KEYS}
          />
        </>
      )}

      <BillReceiptDialog
        open={!!receipt}
        onOpenChange={(open) => !open && setReceipt(null)}
        bill={receipt}
      />
    </div>
  );
};

export default TableOrder;
