import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { type T_UseQueryError } from "@/types/common";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/common/page-header";
import { Form } from "@/components/form";
import ScreenLoader from "@/components/ui/screen-loader";
import { getAllCategories } from "@/pages/categories/service/service";
import { getAllProducts } from "@/pages/product/service/service";
import { getOfferById, updateOffer } from "./service/service";
import { OfferSchema, type T_OfferSchema } from "./schema/schema";
import OfferForm from "./components/offer-form";

const EditOffer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const form = useForm<T_OfferSchema>({
    resolver: zodResolver(OfferSchema),
    defaultValues: {
      name: "",
      description: "",
      discountType: "Percentage",
      discountValue: undefined,
      categoryId: undefined,
      productIds: [],
      active: true,
      startDate: "",
      endDate: "",
    },
  });

  const categoriesQuery = useQuery({
    queryKey: [QUERY_KEYS.CATEGORY_LIST],
    queryFn: () => getAllCategories({ limit: -1 }),
  });

  const productsQuery = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT_LIST],
    queryFn: () => getAllProducts({ limit: -1, page: 1 }),
  });

  const offerQuery = useQuery({
    queryKey: [QUERY_KEYS.OFFER, id],
    queryFn: () => getOfferById(id ?? ""),
    enabled: !!id,
  });

  useEffect(() => {
    if (offerQuery.isSuccess && offerQuery.data) {
      const offer = offerQuery.data.data;
      form.reset({
        name: offer.name,
        description: offer.description ?? "",
        discountType: offer.discountType,
        discountValue: offer.discountValue,
        categoryId: offer.categoryId ?? undefined,
        productIds: offer.products.map((link) => link.productId),
        active: offer.active,
        // The date picker takes a plain yyyy-mm-dd string.
        startDate: offer.startDate
          ? new Date(offer.startDate).toISOString().slice(0, 10)
          : "",
        endDate: offer.endDate
          ? new Date(offer.endDate).toISOString().slice(0, 10)
          : "",
      });
    }
  }, [offerQuery.data, offerQuery.isSuccess, form]);

  const updateOfferMutation = useMutation({
    mutationFn: updateOffer,
    onSuccess: () => {
      toast.success("Offer updated successfully.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.OFFER_LIST] });
      navigate("/offer");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      return toast.error(error.response?.data.message);
    },
  });

  if (offerQuery.isLoading) return <ScreenLoader />;

  return (
    <div className="p-5">
      <title>Edit Offer | Restaurant Management</title>
      <PageHeader
        title="Edit Offer"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Offers", link: "/offer" },
          { title: "Edit", link: `/offer/${id}` },
        ]}
      />

      <div className="px-2">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              updateOfferMutation.mutate({ id: id ?? "", data });
            })}
          >
            <OfferForm
              categories={categoriesQuery.data?.data?.data ?? []}
              products={productsQuery.data?.data?.data ?? []}
              isCategoriesLoading={categoriesQuery.isLoading}
              isProductsLoading={productsQuery.isLoading}
            />

            <div className="flex justify-end items-center space-x-3 mb-5 mt-5">
              <Link to="/offer">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={updateOfferMutation.isPending}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                loading={updateOfferMutation.isPending}
                disabled={updateOfferMutation.isPending}
              >
                Update
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default EditOffer;
