import { useEffect, useMemo, useState } from "react";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveImageUrl } from "@/lib/image-url";

type Props = { value: File | string };

const ImageAttachment = ({ value }: Props) => {
  const [open, setOpen] = useState(false);
  const isFile = value instanceof File;

  const src = useMemo(
    () =>
      isFile ? URL.createObjectURL(value) : (resolveImageUrl(value) ?? ""),
    [value, isFile],
  );

  useEffect(() => {
    return () => {
      if (isFile) URL.revokeObjectURL(src);
    };
  }, [src, isFile]);

  const name = isFile ? value.name : "Product image";
  const description = isFile
    ? `${(value.size / 1024).toFixed(0)} KB`
    : "Current image";

  return (
    <>
      <Attachment>
        <AttachmentTrigger
          type="button"
          aria-label={`Preview ${name}`}
          onClick={() => setOpen(true)}
        />
        <AttachmentMedia variant="image">
          <img src={src} alt={name} />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>{name}</AttachmentTitle>
          <AttachmentDescription>{description}</AttachmentDescription>
        </AttachmentContent>
      </Attachment>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h- gap-3 overflow-y-auto sm:max-w-[min(48.75rem,calc(100%-2rem))]!">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{name}</DialogTitle>
          </DialogHeader>
          <img
            src={src}
            alt={name}
            className="max-h- w-full rounded-md object-contain"
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ImageAttachment;
