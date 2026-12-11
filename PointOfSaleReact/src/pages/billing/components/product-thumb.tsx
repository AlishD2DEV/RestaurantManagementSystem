import { useState } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveImageUrl } from "@/lib/image-url";
import { PRODUCT_ICON_MAP } from "@/lib/product-icons";

/**
 * Product picture in a fixed-shape box. The caller sets the box size (and its
 * aspect ratio); the image always fills it with object-cover, so pictures of
 * any shape come out the same size.
 *
 * With no picture the product's own chosen icon is shown — the same single
 * icon picked in the product form — and only a product that has neither falls
 * back to a plain package glyph.
 */
const ProductThumb = ({
  src,
  icon,
  alt,
  className,
  imgClassName,
}: {
  src?: string | null;
  /** lucide icon slug from the product; used when there's no image. */
  icon?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) => {
  const url = resolveImageUrl(src);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = url !== null && failedUrl !== url;
  // image ?? icon ?? package — the same order the product form saves in.
  // Indexed from the module-level map, never built during render.
  const Icon = showImage ? null : (PRODUCT_ICON_MAP[icon ?? ""] ?? Package);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden bg-muted text-muted-foreground",
        className,
      )}
    >
      {showImage ? (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailedUrl(url)}
          className={cn("size-full object-cover", imgClassName)}
        />
      ) : (
        <span
          className="flex size-full items-center justify-center"
          role="img"
          aria-label={alt}
        >
          <Icon className="size-1/2 max-h-10 max-w-10 text-foreground/75" />
        </span>
      )}
    </div>
  );
};

export default ProductThumb;
