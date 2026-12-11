import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import StatusDialog from "@/components/dialog/status-dialog";
import { QUERY_KEYS } from "@/lib/query-keys";
import {
  getAllCategories,
  setCategoryStatus,
  type T_Categories,
} from "./service/service";

const LIMIT = 10;

const TABLE_HEADS: T_TableHead[] = [
  { key: "name", headName: "Name" },
  { key: "shortName", headName: "Short Name" },
  { key: "active", headName: "Status" },
  { key: "createdAt", headName: "Created At" },
  { key: "updatedAt", headName: "Updated At" },
];

const Categories = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // undefined = all, true = active only, false = inactive only
  const [status, setStatus] = useState<boolean | undefined>(undefined);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selected, setSelected] = useState<T_Categories | null>(null);

  const {
    data: result,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [QUERY_KEYS.CATEGORY_LIST, search, page, status],
    queryFn: () => getAllCategories({ page, limit: LIMIT, search, status }),
  });

  const rows: T_Categories[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;

  // Table debounces the input; we just reset to page 1 when it fires.
  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  return (
    // flex-1 + flex-col: page fills the area under <Header />, so the table can too
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Categories"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Categories", link: "/category" },
        ]}
        createPage="/category/create"
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">
            Failed to load categories.
          </p>
        )}

        <GenericTable<T_Categories>
          tableHeads={TABLE_HEADS}
          data={rows}
          isLoading={isLoading}
          onSearch={handleSearch}
          searchPlaceholder="Search categories..."
          onEdit={(item) => `/category/${item.id}`}
          statusFilter={status}
          onStatusFilterChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          onToggleStatus={(item) => {
            setSelected(item);
            setIsStatusDialogOpen(true);
          }}
          emptyTitle="No categories found"
          emptyDescription="Create a category or try a different search."
          pagination={{ page, limit: LIMIT, total, onPageChange: setPage }}
        />
      </div>

      <StatusDialog
        open={isStatusDialogOpen}
        onOpenChange={setIsStatusDialogOpen}
        itemId={selected?.id ?? ""}
        nextActive={!selected?.active}
        onToggle={setCategoryStatus}
        // A category switch changes what its products and batches can sell.
        queryKeysToInvalidate={[
          [QUERY_KEYS.CATEGORY_LIST],
          [QUERY_KEYS.PRODUCT_LIST],
          [QUERY_KEYS.BATCHES_LIST],
          [QUERY_KEYS.LOW_STOCK],
        ]}
        itemName="Category"
        deactivateNote="All products and batches under this category will be hidden from billing until you activate it again. Their own status is not changed."
      />
    </div>
  );
};

export default Categories;
