import { useState } from "react";
import { Image as ImageIcon, Shapes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PRODUCT_ICONS } from "@/lib/product-icons";
import ProductImageField from "./product-image-field";

export type T_PictureMode = "image" | "icon";

type Props = {
  /** Which picture the saved product will use. */
  mode: T_PictureMode;
  onModeChange: (mode: T_PictureMode) => void;
  image?: string | null;
  icon?: string | null;
  onImageChange: (value: string | null) => void;
  onIconChange: (value: string | null) => void;
  disabled?: boolean;
};

/**
 * The 88-icon picker: a searchable grid of lucide icons. Clicking the chosen
 * one again clears it, so a product can be left without any picture.
 */
const IconPicker = ({
  value,
  onChange,
  disabled,
}: {
  value?: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}) => {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? PRODUCT_ICONS.filter(
        (entry) =>
          entry.label.toLowerCase().includes(needle) ||
          entry.slug.includes(needle),
      )
    : PRODUCT_ICONS;

  return (
    <div className="flex flex-col gap-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search icons…"
        aria-label="Search icons"
        disabled={disabled}
      />
      <div className="grid max-h-56 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border p-2 sm:grid-cols-8">
        {matches.map(({ slug, label, Icon }) => {
          const selected = value === slug;
          return (
            <button
              key={slug}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(selected ? null : slug)}
              className={cn(
                "flex aspect-square items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50",
                selected &&
                  "border-primary bg-primary/10 text-primary ring-1 ring-primary",
              )}
            >
              <Icon className="size-4" />
            </button>
          );
        })}
        {matches.length === 0 && (
          <p className="col-span-full py-6 text-center text-xs text-muted-foreground">
            No icon matches “{query}”.
          </p>
        )}
      </div>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-fit"
          disabled={disabled}
          onClick={() => onChange(null)}
        >
          Clear icon
        </Button>
      )}
    </div>
  );
};

/**
 * Product picture: pick between an uploaded image and a stock icon.
 *
 * The two are mutually exclusive at save time — the active mode decides which
 * value is sent (the other goes out as null) — while switching modes here is
 * harmless, so an upload is never lost just by browsing the icons.
 */
const ProductVisualField = ({
  mode,
  onModeChange,
  image,
  icon,
  onImageChange,
  onIconChange,
  disabled,
}: Props) => {
  const caption =
    mode === "image"
      ? image
        ? "The item picker will show the uploaded image."
        : "No image yet — the item picker will show the icon below."
      : icon
        ? "The item picker will show this icon when there's no image."
        : "No icon selected — the item picker shows a default package icon.";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={mode === "image" ? "primary" : "outline"}
          aria-pressed={mode === "image"}
          onClick={() => onModeChange("image")}
        >
          <ImageIcon className="mr-1.5 size-4" />
          Image
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "icon" ? "primary" : "outline"}
          aria-pressed={mode === "icon"}
          onClick={() => onModeChange("icon")}
        >
          <Shapes className="mr-1.5 size-4" />
          Icon
        </Button>
      </div>

      {mode === "image" ? (
        <ProductImageField
          value={image}
          onChange={onImageChange}
          disabled={disabled}
        />
      ) : (
        <IconPicker value={icon} onChange={onIconChange} disabled={disabled} />
      )}

      <p className="text-xs text-muted-foreground">{caption}</p>
    </div>
  );
};

export default ProductVisualField;
