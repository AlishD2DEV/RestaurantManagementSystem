import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";

import PageHeader from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { QUERY_KEYS } from "@/lib/query-keys";
import TableCard from "@/pages/tables/components/table-card";
import {
  getAllTables,
  type T_DiningTable,
  type T_TableStatus,
} from "@/pages/tables/service/service";

const STATUS_FILTERS: { label: string; value: T_TableStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Available", value: "AVAILABLE" },
  { label: "Occupied", value: "OCCUPIED" },
  { label: "Reserved", value: "RESERVED" },
];

/**
 * Take Order: the floor board waiters and admins use to take orders.
 * Tapping a table opens its order screen; occupied tables also carry a
 * Bill Table button that opens the order with the Pay dialog ready.
 */
const TakeOrder = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<T_TableStatus | "ALL">("ALL");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.TABLE_LIST],
    queryFn: () => getAllTables(),
    refetchInterval: 15000,
  });

  const tables: T_DiningTable[] = useMemo(
    () => result?.data ?? [],
    [result],
  );

  const visibleTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((table) => {
      if (statusFilter !== "ALL" && table.status !== statusFilter) return false;
      if (!q) return true;
      return `table ${table.number}`.includes(q);
    });
  }, [tables, search, statusFilter]);

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <title>Take Order | Restaurant Management</title>
      <PageHeader
        title="Take Order"
        description="Pick a table to take its order. Bill an occupied table directly from its card."
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Take Order", link: "/take-order" },
        ]}
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search tables"
              className="h-9 w-44 rounded-lg pl-9 shadow-none"
              placeholder="Find table..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatusFilter(filter.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  statusFilter === filter.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground/80 hover:bg-muted",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {isError && (
          <p className="mb-3 text-sm text-destructive">Failed to load tables</p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border bg-muted/40"
              />
            ))}
          </div>
        ) : visibleTables.length === 0 ? (
          <div className="grid flex-1 place-items-center rounded-xl border border-dashed py-16">
            <div className="text-center">
              <p className="text-sm font-medium">
                {tables.length === 0 ? "No tables yet" : "No tables match"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {tables.length === 0
                  ? "Ask an admin to create a dining table first."
                  : "Try a different search or filter."}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {visibleTables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                canManage={false}
                onOpen={() => navigate(`/order/${table.id}`)}
                onEdit={() => {}}
                onDelete={() => {}}
                onBill={
                  table.activeOrder
                    ? () => navigate(`/order/${table.id}?pay=1`)
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TakeOrder;
