import AlertHandler from "@/components/common/alert-handler";
import type { T_ProductsWithBatches } from "../types/types";
import ProductCard from "./product-card";
import EmptyProductState from "./empty-product-state";
import { ProductGridSkeleton } from "./product-card-skeleton";

/**
 * The product grid. The column count is chosen by the layout: two on a
 * phone, three on a tablet, three or four on a laptop.
 */
const ProductGrid = ({
  products,
  isLoading,
  isError,
  isSearching,
  searchTerm = "",
  columnsClassName,
  cartProductIds,
  onAdd,
}: {
  products: T_ProductsWithBatches[];
  isLoading: boolean;
  isError: boolean;
  isSearching: boolean;
  searchTerm?: string;
  columnsClassName: string;
  cartProductIds: Set<string>;
  onAdd: (product: T_ProductsWithBatches) => void;
}) => {
  if (isLoading) {
    return (
      <ProductGridSkeleton columnsClassName={columnsClassName} count={8} />
    );
  }

  if (isError) {
    return (
      <AlertHandler
        variant="error"
        title="Error Occured"
        message={
          isSearching
            ? "Something went wrong while searching products."
            : "Something went wrong while fetching products. Please try again."
        }
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyProductState isSearching={isSearching} searchTerm={searchTerm} />
    );
  }

  return (
    <div className={columnsClassName}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id ?? index}
          product={product}
          inCart={cartProductIds.has(product.id)}
          onAdd={onAdd}
        />
      ))}
    </div>
  );
};

export default ProductGrid;
