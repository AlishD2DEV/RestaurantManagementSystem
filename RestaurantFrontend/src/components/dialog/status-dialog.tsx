import { type FC, type ReactNode } from "react";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { type T_UseQueryError } from "@/types/common";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  /** The state the item should end up in (true = activate, false = deactivate). */
  nextActive: boolean;
  /**
   * Calls the status API. The dialog only reads `message` from the result, so
   * any API response body (they all carry `message`) is accepted here.
   */
  onToggle: (args: {
    id: string;
    active: boolean;
  }) => Promise<{ message?: string }>;
  queryKeysToInvalidate?: QueryKey[];
  /** e.g. "Category", "Item" */
  itemName?: string;
  /** Extra line explaining what deactivating affects. */
  deactivateNote?: ReactNode;
  onSuccessCallback?: () => void;
};

const StatusDialog: FC<Props> = ({
  open,
  onOpenChange,
  itemId,
  nextActive,
  onToggle,
  queryKeysToInvalidate = [],
  itemName = "item",
  deactivateNote,
  onSuccessCallback,
}) => {
  const qc = useQueryClient();
  const verb = nextActive ? "Activate" : "Deactivate";

  const mutation = useMutation({
    mutationFn: () => onToggle({ id: itemId, active: nextActive }),
    onSuccess: (res) => {
      toast.success(
        res?.message ||
          `${itemName} ${nextActive ? "activated" : "deactivated"} successfully`,
      );
      queryKeysToInvalidate.forEach((queryKey) =>
        qc.invalidateQueries({ queryKey }),
      );
      onSuccessCallback?.();
      onOpenChange(false);
    },
    onError: (error: AxiosError<T_UseQueryError>) => {
      toast.error(
        error.response?.data?.message ||
          `Failed to ${verb.toLowerCase()} ${itemName.toLowerCase()}`,
      );
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>
          {verb} {itemName}
        </DialogTitle>
        <p className="mt-3 mb-5 text-muted-foreground">
          {nextActive
            ? `This ${itemName.toLowerCase()} will be available for ordering and billing again.`
            : (deactivateNote ??
              `This ${itemName.toLowerCase()} will be hidden from ordering and billing until you activate it again.`)}
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant={nextActive ? "primary" : "destructive"}
            onClick={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Saving..." : verb}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StatusDialog;
