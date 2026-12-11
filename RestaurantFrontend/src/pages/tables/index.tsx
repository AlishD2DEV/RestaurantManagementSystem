import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { PlusIcon, SearchIcon } from "lucide-react";

import PageHeader from "@/components/common/page-header";
import ConfirmDeleteDialog from "@/components/dialog/delete-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { QUERY_KEYS } from "@/lib/query-keys";
import { useAuth } from "@/auth/context/auth-context";
import TableCard from "./components/table-card";
import TableDialog from "./components/table-dialog";
import {
  getAllTables,
  removeTable,
  type T_DiningTable,
  type T_TableStatus,
} from "./service/service";

const STATUS_FILTERS: { label: string; value: T_TableStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Available", value: "AVAILABLE" },
  { label: "Occupied", value: "OCCUPIED" },
  { label: "Reserved", value: "RESERVED" },
];

/**
 * The floor board: every dining table as a card. Cards show live status and
 * the running order (elapsed time + total), and open the order screen.
 */
const Tables = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<T_TableStatus | "ALL">("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<T_DiningTable | null>(null);
  const [deletingId, setDeletingId] = useState("");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.TABLE_LIST],
    queryFn: () => getAllTables(),
    refetchInterval: 30000, // keep the floor board live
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

  const openCreate = () => {
    setEditingTable(null);
    setDialogOpen(true);
  };

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <title>Tables | Restaurant Management</title>
      <PageHeader
        title="Tables"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Tables", link: "/tables" },
        ]}
        actions={
          isAdmin ? (
            <Button type="button" size="sm" onClick={openCreate}>
              <PlusIcon className="size-4" />
              New Table
            </Button>
          ) : undefined
        }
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
                {tables.length === 0 && isAdmin
                  ? "Create your first dining table to start taking orders."
                  : "Try a different search or filter."}
              </p>
              {tables.length === 0 && isAdmin && (
                <Button type="button" size="sm" className="mt-3" onClick={openCreate}>
                  <PlusIcon className="size-4" />
                  New Table
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {visibleTables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                canManage={isAdmin}
                onOpen={() => navigate(`/order/${table.id}`)}
                onEdit={() => {
                  setEditingTable(table);
                  setDialogOpen(true);
                }}
                onDelete={() => setDeletingId(table.id)}
              />
            ))}
          </div>
        )}
      </div>

      <TableDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        table={editingTable}
      />
      <ConfirmDeleteDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId("")}
        itemId={deletingId}
        onDelete={removeTable}
        queryKeysToInvalidate={[[QUERY_KEYS.TABLE_LIST]]}
        itemName="Table"
      />
    </div>
  );
};

export default Tables;
