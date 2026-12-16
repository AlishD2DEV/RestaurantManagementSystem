import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import { type T_UseQueryError } from "@/types/common";
import { QUERY_KEYS } from "@/lib/query-keys";
import { mapFieldsOnError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/common/page-header";
import { Form } from "@/components/form";
import { getAllCategories } from "@/pages/categories/service/service";
import { getAllProducts } from "@/pages/product/service/service";
import { createOffer } from "./service/service";
import { OfferSchema, type T_OfferSchema } from "./schema/schema";
import OfferForm from "./components/offer-form";

const CreateOffer = () => {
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
    queryFn: () => getAllCategories({ limit: -1, page: 1 }),
  });

  const productsQuery = useQuery({
    queryKey: [QUERY_KEYS.PRODUCT_LIST],
    queryFn: () => getAllProducts({ limit: -1, page: 1 }),
  });

  const categories = categoriesQuery.data?.data?.data ?? [];
  const products = productsQuery.data?.data?.data ?? [];

  const createOfferMutation = useMutation({
    mutationFn: createOffer,
    onSuccess: () => {
      toast.success("Offer created successfully.");
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.OFFER_LIST] });
      navigate("/offer");
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      mapFieldsOnError(error, form.setError);
      return toast.error(error.response?.data.message);
    },
  });

  return (
    <div className="p-5">
      <title>Create Offer | Restaurant Management</title>
      <PageHeader
        title="Create Offer"
        breadCrumbItems={[
          { title: "Home", link: "/" },
          { title: "Offers", link: "/offer" },
          { title: "Create", link: "/offer/create" },
        ]}
      />

      <div className="px-2">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              createOfferMutation.mutate(data);
            })}
          >
            <OfferForm
              categories={categories}
              products={products}
              isCategoriesLoading={categoriesQuery.isLoading}
              isProductsLoading={productsQuery.isLoading}
            />

            <div className="flex justify-end items-center space-x-3 mb-5 mt-5">
              <Link to="/offer">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={createOfferMutation.isPending}
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                loading={createOfferMutation.isPending}
                disabled={createOfferMutation.isPending}
              >
                Create
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default CreateOffer;
