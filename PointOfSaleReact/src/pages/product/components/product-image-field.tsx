import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MAX_UPLOAD_BYTES, prepareImage } from "@/lib/prepare-image";
import type { T_UseQueryError } from "@/types/common";
import { uploadProductImage } from "../service/service";
import ImageAttachment from "./image-attachment";

type Props = {
  value?: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
};

const ProductImageField = ({ value, onChange, disabled }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [stage] = useState("Uploading image…");

  const upload = useMutation({
    mutationFn: async (file: File) => {
      // Sirf resize + webp ma convert, background remove gardaina
      const prepared = await prepareImage(file);
      if (prepared.size > MAX_UPLOAD_BYTES)
        throw new Error("Image is too large (max 5 MB).");
      return uploadProductImage(prepared);
    },
    onSuccess: (res) => {
      onChange(res.data.image);
      toast.success("Image uploaded, click Update to save.");
    },
    onError: (error: unknown) => {
      const message = isAxiosError<T_UseQueryError>(error)
        ? (error.response?.data?.message ?? "Failed to upload image.")
        : error instanceof Error
          ? error.message
          : "Failed to upload image.";
      toast.error(message);
    },
  });

  // Image cha bhane - sirf preview + Replace button, Remove button chaina
  if (value) {
    return (
      <div className="flex flex-col gap-3">
        <ImageAttachment value={value} />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || upload.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="mr-2 size-4" />
            Replace image
          </Button>
          {upload.isPending && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              {stage}
            </p>
          )}
        </div>
        <Input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          disabled={disabled || upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
            e.target.value = "";
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        disabled={disabled || upload.isPending}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate(file);
          e.target.value = "";
        }}
      />
      {upload.isPending && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          {stage}
        </p>
      )}
    </div>
  );
};

export default ProductImageField;
