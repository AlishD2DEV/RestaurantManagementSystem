import { PackageOpen, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

type EmptyProductStateProps = {
  isSearching?: boolean;
  searchTerm?: string;
  className?: string;
};

const EmptyProductState = ({
  isSearching = false,
  searchTerm = "",
  className,
}: EmptyProductStateProps) => {
  const isSearchEmpty = isSearching && searchTerm.trim().length > 0;

  return (
    <div
      className={cn(
        "flex min-h- flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-8 text-center shadow-sm",
        className,
      )}
    >
      <div className="grid size-14 place-items-center rounded-full bg-muted">
        {isSearchEmpty ? (
          <SearchX className="size-7 text-muted-foreground" />
        ) : (
          <PackageOpen className="size-7 text-muted-foreground" />
        )}
      </div>

      <div className="space-y-1.5">
        <h3 className="text-base font-semibold">
          {isSearchEmpty ? "No products found" : "No products available"}
        </h3>
        <p className="max-w- text-sm text-muted-foreground">
          {isSearchEmpty
            ? `We couldn't find anything for "${searchTerm.trim()}". Try a different keyword or check another category.`
            : "This category doesn't have any products yet. Select another category or add products to get started."}
        </p>
      </div>

      {isSearchEmpty && (
        <div className="mt-1 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          Tip: Search by product name or category
        </div>
      )}
    </div>
  );
};

export default EmptyProductState;
