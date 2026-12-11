import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import ConfirmDeleteDialog from "@/components/dialog/delete-dialog";
import { QUERY_KEYS } from "@/lib/query-keys";
import { formatDate } from "@/lib/utils";
import { getAllBills, removeBill } from "./service/service";
import type { T_BillData } from "./types/types";
import { Badge } from "@/components/ui/badge";

const LIMIT = 10;

const TABLE_HEADS: T_TableHead[] = [
  { key: "billNumber", headName: "Bill No" },
  { key: "productNames", headName: "Products", minWidth: 220 },
  { key: "total", headName: "Total", minWidth: 120 },
  { key: "finalBillAmount", headName: "Payable", minWidth: 120 },
  { key: "createdAt", headName: "Created At", minWidth: 140 },
];

// Decimal columns arrive as strings, so normalise before formatting.
const toAmount = (value: number | string) =>
  typeof value === "string" ? Number(value) : value;

const Bills = () => {
  const [page, setPage] = useState(1);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState("");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.BILL_LIST, page],
    queryFn: () => getAllBills({ page, limit: LIMIT }),
  });

  const bills: T_BillData[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;

  const handleSearch = useCallback(() => {
    setPage(1);
  }, []);

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Bills"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Bills", link: "/bill" },
        ]}
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">Failed to load bills</p>
        )}

        <GenericTable<T_BillData>
          tableHeads={TABLE_HEADS}
          data={bills}
          renderRow={(bill) => ({
            billNumber: `BILL-${String(bill.billNumber).padStart(4, "0")}`,
            productNames: (
              <div className="flex flex-wrap gap-1">
                {bill.billItems.map((item) => (
                  <Badge key={item.id} variant="secondary" className="text-xs">
                    {item.product.name} × {item.quantity}
                  </Badge>
                ))}
              </div>
            ),
            total: `Rs. ${toAmount(bill.total).toLocaleString()}`,
            finalBillAmount: (
              <span className="font-semibold">
                Rs. {toAmount(bill.finalBillAmount).toLocaleString()}
              </span>
            ),
            createdAt: (
              <span className="text-muted-foreground">
                {formatDate(bill.createdAt)}
              </span>
            ),
          })}
          isLoading={isLoading}
          onSearch={handleSearch}
          searchPlaceholder="Search bills..."
          onDelete={(item: T_BillData) => {
            setSelectedItemId(item.id);
            setIsDeleteDialogOpen(true);
          }}
          emptyTitle="No bills found"
          emptyDescription="Bills you create from the billing screen will appear here."
          pagination={{ page, limit: LIMIT, total, onPageChange: setPage }}
        />
      </div>

      <ConfirmDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        itemId={selectedItemId}
        onDelete={removeBill}
        queryKeysToInvalidate={[[QUERY_KEYS.BILL_LIST]]}
        itemName="Bill"
      />
    </div>
  );
};

export default Bills;
