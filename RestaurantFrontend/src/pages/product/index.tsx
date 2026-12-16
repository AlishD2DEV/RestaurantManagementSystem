import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import StatusDialog from "@/components/dialog/status-dialog";
import StatusBadge from "@/components/ui/status-badge";
import { QUERY_KEYS } from "@/lib/query-keys";
import { formatDate } from "@/lib/utils";

import {
  type T_Products,
  getAllProducts,
  setProductStatus,
} from "./service/service";
import { Badge } from "@/components/ui/badge";

const TABLE_HEADS: T_TableHead<T_Products>[] = [
  { key: "name", headName: "Name", minWidth: 180 },
  { key: "shortName", headName: "Short Name", minWidth: 140 },
  { key: "category", headName: "Category", minWidth: 160 },
  { key: "price", headName: "Price", minWidth: 110 },
  { key: "quantity", headName: "Stock", minWidth: 90 },
  { key: "active", headName: "Status", minWidth: 150 },
  { key: "createdAt", headName: "Created At", minWidth: 140 },
  { key: "updatedAt", headName: "Updated At", minWidth: 140 },
];

const Products = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // undefined = all, true = active only, false = inactive only
  const [status, setStatus] = useState<boolean | undefined>(undefined);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selected, setSelected] = useState<T_Products | null>(null);

  const {
    data: result,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT_LIST, search, page, status],
    queryFn: () => getAllProducts({ page, limit: 10, search, status }),
  });

  const products: T_Products[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Items"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Items", link: "/product" },
        ]}
        createPage="/product/create"
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">
            Failed to load products
          </p>
        )}

        <GenericTable<T_Products>
          tableHeads={TABLE_HEADS}
          data={products}
          renderRow={(p) => ({
            name: p.name,
            shortName: p.shortName,
            category: <Badge>{p.category?.name}</Badge>,
            price: `Rs. ${p.price.toLocaleString()}`,
            quantity: p.quantity,
            // A product is only sellable while its category is active too.
            active: (
              <div className="flex items-center gap-2">
                <StatusBadge
                  status={p.active && p.category?.active !== false}
                />
                {p.active && p.category?.active === false && (
                  <span className="text-xs text-muted-foreground">
                    category off
                  </span>
                )}
              </div>
            ),
            createdAt: (
              <span className="text-muted-foreground">
                {formatDate(p.createdAt)}
              </span>
            ),
            updatedAt: (
              <span className="text-muted-foreground">
                {formatDate(p.updatedAt)}
              </span>
            ),
          })}
          isLoading={isLoading}
          onSearch={handleSearch}
          searchPlaceholder="Search items..."
          onEdit={(item) => `/product/${item.id}`}
          statusFilter={status}
          onStatusFilterChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          onToggleStatus={(item) => {
            setSelected(item);
            setIsStatusDialogOpen(true);
          }}
          emptyTitle="No items found"
          emptyDescription="Create an item or try a different search."
          pagination={{ page, limit: 10, total, onPageChange: setPage }}
        />
      </div>

      <StatusDialog
        open={isStatusDialogOpen}
        onOpenChange={setIsStatusDialogOpen}
        itemId={selected?.id ?? ""}
        nextActive={!selected?.active}
        onToggle={setProductStatus}
        queryKeysToInvalidate={[
          [QUERY_KEYS.PRODUCT_LIST],
          [QUERY_KEYS.LOW_STOCK],
        ]}
        itemName="Item"
        deactivateNote="This item will be hidden from ordering and billing until you activate it again."
      />
    </div>
  );
};

export default Products;
