import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import PageHeader from "@/components/common/page-header";
import GenericTable, { type T_TableHead } from "@/components/generic-table";
import ConfirmDeleteDialog from "@/components/dialog/delete-dialog";
import { Badge } from "@/components/ui/badge";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getAllOffers, removeOffer, type T_Offer } from "./service/service";

const TABLE_HEADS: T_TableHead[] = [
  { key: "name", headName: "Offer" },
  { key: "discount", headName: "Discount" },
  { key: "appliesTo", headName: "Applies To", minWidth: 200 },
  { key: "period", headName: "Period", minWidth: 160 },
  { key: "status", headName: "Status" },
];

const Offers = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState("");

  const { data: result, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.OFFER_LIST, search, page],
    queryFn: () => getAllOffers({ page, limit: 10, search }),
  });

  const offers: T_Offer[] = result?.data?.data ?? [];
  const total: number = result?.data?.pagination?.total ?? 0;

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  return (
    <div className="flex flex-1 flex-col px-5 py-2">
      <PageHeader
        title="Offers"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Offers", link: "/offer" },
        ]}
        createPage="/offer/create"
      />

      <div className="flex flex-1 flex-col px-8 pt-2">
        {isError && (
          <p className="mb-3 text-sm text-destructive">
            Failed to load offers
          </p>
        )}

        <GenericTable<T_Offer>
          tableHeads={TABLE_HEADS}
          data={offers}
          renderRow={(offer) => ({
            name: (
              <div className="min-w-0">
                <p className="truncate font-medium">{offer.name}</p>
                {offer.description && (
                  <p className="truncate text-xs text-muted-foreground">
                    {offer.description}
                  </p>
                )}
              </div>
            ),
            discount: (
              <span className="font-medium tabular-nums">
                {offer.discountType === "Percentage"
                  ? `${offer.discountValue}%`
                  : `Rs. ${offer.discountValue}`}
              </span>
            ),
            appliesTo: (
              <div className="flex flex-wrap gap-1">
                {offer.products.length > 0 ? (
                  offer.products.slice(0, 2).map((link) => (
                    <Badge key={link.id} variant="secondary" className="text-xs">
                      {link.product.name}
                    </Badge>
                  ))
                ) : (
                  <Badge variant="outline" className="text-xs">
                    Whole category
                  </Badge>
                )}
                {offer.products.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{offer.products.length - 2} more
                  </Badge>
                )}
              </div>
            ),
            period: (
              <span className="text-xs text-muted-foreground">
                {offer.startDate || offer.endDate
                  ? `${offer.startDate ? new Date(offer.startDate).toLocaleDateString() : "Always"} → ${
                      offer.endDate
                        ? new Date(offer.endDate).toLocaleDateString()
                        : "Always"
                    }`
                  : "Always on"}
              </span>
            ),
            status: offer.isLive ? (
              <Badge variant="default" className="text-xs">
                Live
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                {offer.active ? "Scheduled" : "Inactive"}
              </Badge>
            ),
          })}
          isLoading={isLoading}
          onSearch={handleSearch}
          searchPlaceholder="Search offers..."
          onEdit={(item) => `/offer/${item.id}`}
          onDelete={(item) => {
            setSelectedItemId(item.id);
            setIsDeleteDialogOpen(true);
          }}
          emptyTitle="No offers found"
          emptyDescription="Create an offer to discount a category or a product."
          pagination={{ page, limit: 10, total, onPageChange: setPage }}
        />
      </div>

      <ConfirmDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        itemId={selectedItemId}
        onDelete={removeOffer}
        queryKeysToInvalidate={[[QUERY_KEYS.OFFER_LIST]]}
        itemName="Offer"
      />
    </div>
  );
};

export default Offers;
