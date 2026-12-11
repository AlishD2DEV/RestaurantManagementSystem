import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import StatusDialog from "@/components/dialog/status-dialog";
import StatusBadge from "@/components/ui/status-badge";
import { QUERY_KEYS } from "@/lib/query-keys";
import { formatDate } from "@/lib/utils";
import {
  getAllBatches,
  setBatchStatus,
  type T_Batches,
} from "./service/service";

const TABLE_HEADS: T_TableHead[] = [
  { key: "batchNumber", headName: "Batch Number" },
  { key: "product", headName: "Product" },
  { key: "costPrice", headName: "Cost Price" },
  { key: "price", headName: "Price" },
  { key: "quantity", headName: "Quantity" },
  { key: "active", headName: "Status", minWidth: 150 },
  { key: "createdAt", headName: "Created At" },
  { key: "updatedAt", headName: "Updated At" },
];

const Batches = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // undefined = all, true = active only, false = inactive only
  const [status, setStatus] = useState<boolean | undefined>(undefined);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selected, setSelected] = useState<T_Batches | null>(null);

  const {
    data: result,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [QUERY_KEYS.BATCHES_LIST, search, page, status],
    queryFn: () => getAllBatches({ page, limit: 10, search, status }),
  });
  const batches: T_Batches[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;
  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Batches"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Batches", link: "/batch" },
        ]}
        createPage="/batch/create"
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">
            Failed to load batches
          </p>
        )}

        <GenericTable<T_Batches>
          tableHeads={TABLE_HEADS}
          data={batches}
          renderRow={(b) => ({
            batchNumber: b.batchNumber,
            product: b.product.name,
            costPrice: b.costPrice,
            price: b.price,
            quantity: b.quantity,
            // A batch is only sellable while its product and category are too.
            active: (
              <div className="flex items-center gap-2">
                <StatusBadge
                  status={
                    b.active &&
                    b.product.active &&
                    b.product.category?.active !== false
                  }
                />
                {b.active && !b.product.active && (
                  <span className="text-xs text-muted-foreground">
                    product off
                  </span>
                )}
                {b.active &&
                  b.product.active &&
                  b.product.category?.active === false && (
                    <span className="text-xs text-muted-foreground">
                      category off
                    </span>
                  )}
              </div>
            ),
            createdAt: (
              <span className="text-muted-foreground">
                {formatDate(b.createdAt)}
              </span>
            ),
            updatedAt: (
              <span className="text-muted-foreground">
                {formatDate(b.updatedAt)}
              </span>
            ),
          })}
          isLoading={isLoading}
          onSearch={handleSearch}
          searchPlaceholder="Search by batch number, product or category…"
          onEdit={(item) => `/batch/${item.id}`}
          statusFilter={status}
          onStatusFilterChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          onToggleStatus={(item) => {
            setSelected(item);
            setIsStatusDialogOpen(true);
          }}
          emptyTitle="No batches found"
          emptyDescription="Create a batch or try a different search."
          pagination={{ page, limit: 10, total, onPageChange: setPage }}
        />
      </div>

      <StatusDialog
        open={isStatusDialogOpen}
        onOpenChange={setIsStatusDialogOpen}
        itemId={selected?.id ?? ""}
        nextActive={!selected?.active}
        onToggle={setBatchStatus}
        queryKeysToInvalidate={[
          [QUERY_KEYS.BATCHES_LIST],
          [QUERY_KEYS.PRODUCT_LIST],
          [QUERY_KEYS.LOW_STOCK],
        ]}
        itemName="Batch"
        deactivateNote="This batch will be hidden from billing and its stock won't be counted until you activate it again."
      />
    </div>
  );
};

export default Batches;
