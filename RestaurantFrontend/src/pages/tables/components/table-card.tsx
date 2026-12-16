import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Clock3Icon,
  PencilIcon,
  Trash2Icon,
  UsersIcon,
  UtensilsCrossedIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useElapsed } from "@/hooks/use-elapsed";
import type { T_DiningTable } from "../service/service";

const STATUS_META: Record<
  T_DiningTable["status"],
  { label: string; className: string }
> = {
  AVAILABLE: {
    label: "Available",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  OCCUPIED: {
    label: "Occupied",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  RESERVED: {
    label: "Reserved",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
};

/**
 * One dining table as a card: number, capacity, status colour and — when the
 * table is taken — the live order with how long the guests have been seated.
 * The whole card opens the order screen.
 */
const TableCard = ({
  table,
  canManage,
  onOpen,
  onEdit,
  onDelete,
  onBill,
}: {
  table: T_DiningTable;
  canManage: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** When provided, occupied tables get a Bill Table shortcut on the card. */
  onBill?: () => void;
}) => {
  const meta = STATUS_META[table.status];
  const order = table.activeOrder;
  const elapsed = useElapsed(order?.orderedAt);

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "group relative cursor-pointer p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring",
        table.status === "OCCUPIED" && "border-destructive/40",
        table.status === "AVAILABLE" && "border-emerald-500/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-lg text-base font-bold tabular-nums",
              table.status === "OCCUPIED"
                ? "bg-destructive/10 text-destructive"
                : table.status === "AVAILABLE"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
            )}
          >
            {table.number}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              Table {table.number}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <UsersIcon className="size-3" /> {table.capacity} seats
            </p>
          </div>
        </div>
        <Badge variant="outline" className={cn("text-[11px]", meta.className)}>
          {meta.label}
        </Badge>
      </div>

      {order ? (
        <div className="mt-3 space-y-1.5 rounded-lg border bg-muted/40 px-2.5 py-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">#{order.orderNumber}</span>
            <span className="flex items-center gap-1 font-medium tabular-nums text-muted-foreground">
              <Clock3Icon className="size-3" />
              {elapsed}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <UtensilsCrossedIcon className="size-3" />
              {order._count?.items ?? 0} item
              {(order._count?.items ?? 0) === 1 ? "" : "s"}
            </span>
            <span className="tabular-nums">
              Rs. {order.total.toLocaleString()}
            </span>
          </div>
          {order.waiter && (
            <p className="truncate text-[11px] text-muted-foreground">
              Waiter: {order.waiter.username}
            </p>
          )}
          {onBill && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2 h-8 w-full"
              onClick={(e) => {
                e.stopPropagation();
                onBill();
              }}
            >
              Bill Table
            </Button>
          )}
        </div>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed px-2.5 py-2 text-center text-xs text-muted-foreground">
          Tap to take an order
        </p>
      )}

      {canManage && (
        <div
          className="absolute right-2 top-1/2 hidden -translate-y-1/2 flex-col gap-1 group-hover:flex"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="size-7 shadow-sm"
            aria-label={`Edit table ${table.number}`}
            onClick={onEdit}
          >
            <PencilIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="size-7 text-destructive shadow-sm hover:text-destructive"
            aria-label={`Delete table ${table.number}`}
            onClick={onDelete}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      )}
    </Card>
  );
};

export default TableCard;
