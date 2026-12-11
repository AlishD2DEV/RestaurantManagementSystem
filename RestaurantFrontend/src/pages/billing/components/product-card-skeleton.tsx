import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const ProductCardSkeleton = () => {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex h-full flex-col gap-2 p-3">
        <Skeleton className="aspect-[4/3] w-full rounded-md" />
        <div className="space-y-2 pt-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
};

type ProductGridSkeletonProps = {
  columnsClassName: string;
  count?: number;
};

export const ProductGridSkeleton = ({
  columnsClassName,
  count = 8,
}: ProductGridSkeletonProps) => {
  return (
    <div className={cn(columnsClassName)}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
};

export default ProductCardSkeleton;
