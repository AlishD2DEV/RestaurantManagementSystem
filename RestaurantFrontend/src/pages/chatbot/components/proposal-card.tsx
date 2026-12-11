import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Ban, Check, Loader2, X } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QUERY_KEYS } from "@/lib/query-keys";
import { confirmProposal, cancelProposal } from "../service/service";
import type { T_ItemResult, T_Proposal } from "../types/types";

const TYPE_LABELS: Record<string, string> = {
  create_products: "Create products",
  create_category: "Create category",
  update_product: "Update product",
  update_category: "Update category",
  create_offer: "Create offer",
  update_offer: "Update offer",
  add_batch: "Add batch (restock)",
  update_batch: "Update batch",
};

/** Everything the app shows changes for, so a confirm updates it at once. */
const INVALIDATE_KEYS = [
  QUERY_KEYS.PRODUCT_LIST,
  QUERY_KEYS.CATEGORY_LIST,
  QUERY_KEYS.BATCHES_LIST,
  QUERY_KEYS.OFFER_LIST,
  QUERY_KEYS.DASHBOARD_SUMMARY,
  QUERY_KEYS.DASHBOARD_REVENUE_TREND,
  QUERY_KEYS.DASHBOARD_SALES_BY_CATEGORY,
  QUERY_KEYS.DASHBOARD_PROFIT,
  QUERY_KEYS.DASHBOARD_SALES_BY_HOUR,
  QUERY_KEYS.DASHBOARD_SEASONAL_PRODUCTS,
  QUERY_KEYS.LOW_STOCK,
  QUERY_KEYS.BEST_SELLERS,
  QUERY_KEYS.TOTAL_SALES,
];

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const show = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value);
};

const cellClass = "px-2 py-1.5 align-top text-xs";

/**
 * The confirmation card the server's `proposal` event produces: a read-only
 * preview (rows or old → new diffs), the warnings, and Confirm / Cancel.
 * Nothing was written yet — confirm runs the proposal through the app's own
 * services, then invalidates every affected query.
 */
export function ProposalCard({
  proposal,
  onResults,
}: {
  proposal: T_Proposal;
  onResults?: (results: T_ItemResult[]) => void;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"idle" | "confirming" | "cancelling">(
    "idle",
  );
  const [outcome, setOutcome] = useState<{
    state: "confirmed" | "cancelled";
    results?: T_ItemResult[];
  } | null>(
    proposal.status === "confirmed"
      ? { state: "confirmed" }
      : proposal.status === "cancelled"
        ? { state: "cancelled" }
        : null,
  );

  const pending = proposal.status === "pending" && !outcome;
  const busy = status !== "idle";

  const handleConfirm = async () => {
    if (busy || !pending) return; // double-click guard
    setStatus("confirming");
    try {
      const response = await confirmProposal(proposal.id);
      setOutcome({ state: "confirmed", results: response.results });
      onResults?.(response.results);

      const okCount = response.results.filter((result) => result.ok).length;
      if (okCount === response.results.length && okCount > 0)
        toast.success(
          `${TYPE_LABELS[proposal.type] ?? "Change"} applied (${okCount} item${okCount === 1 ? "" : "s"})`,
        );
      else if (okCount > 0)
        toast.warning(
          `${okCount} of ${response.results.length} items applied — see the details below`,
        );
      else toast.error("Nothing was applied — see the details below");

      await Promise.all(
        INVALIDATE_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not confirm this proposal";
      toast.error(message);
    } finally {
      setStatus("idle");
    }
  };

  const handleCancel = async () => {
    if (busy || !pending) return;
    setStatus("cancelling");
    try {
      await cancelProposal(proposal.id);
      setOutcome({ state: "cancelled" });
      toast("Proposal cancelled");
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not cancel this proposal";
      toast.error(message);
    } finally {
      setStatus("idle");
    }
  };

  const label = TYPE_LABELS[proposal.type] ?? "Change";

  return (
    <Card className="w-full border-primary/30 bg-popover">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">{label}</CardTitle>
          <Badge variant={pending ? "default" : "secondary"}>
            {pending ? "Awaiting confirmation" : outcome?.state ?? proposal.status}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {pending ? (
            <>
              Nothing is saved until you press Confirm · expires{" "}
              {formatTime(proposal.expiresAt)}
            </>
          ) : (
            "This proposal is closed."
          )}
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        {proposal.warnings.length > 0 && (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2">
            <p className="mb-1 flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-500">
              <AlertTriangle className="size-3.5" /> Check before confirming
            </p>
            <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-700 dark:text-amber-400">
              {proposal.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="max-h-64 overflow-auto rounded-md border">
          {proposal.preview.kind === "rows" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cellClass}>#</TableHead>
                  <TableHead className={cellClass}>Name</TableHead>
                  <TableHead className={cellClass}>Short</TableHead>
                  <TableHead className={cellClass}>Category</TableHead>
                  <TableHead className={cellClass}>Cost</TableHead>
                  <TableHead className={cellClass}>Price</TableHead>
                  <TableHead className={cellClass}>Qty</TableHead>
                  <TableHead className={cellClass}>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {proposal.preview.rows.map((row) => (
                  <TableRow key={row.index}>
                    <TableCell className={cellClass}>{row.index}</TableCell>
                    <TableCell className={cellClass}>{row.name}</TableCell>
                    <TableCell className={cellClass}>{row.shortName}</TableCell>
                    <TableCell className={cellClass}>
                      {row.category ?? "—"}
                      {row.newCategory && (
                        <Badge variant="outline" className="ml-1 px-1 text-[10px]">
                          new
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className={cellClass}>{show(row.costPrice)}</TableCell>
                    <TableCell className={cellClass}>{show(row.price)}</TableCell>
                    <TableCell className={cellClass}>{show(row.quantity)}</TableCell>
                    <TableCell
                      className={`${cellClass} ${
                        row.warnings.length
                          ? "font-medium text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {row.warnings.length ? row.warnings.join(", ") : "OK"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {proposal.preview.kind === "diff" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={cellClass}>Field</TableHead>
                  <TableHead className={cellClass}>From</TableHead>
                  <TableHead className={cellClass}>To</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {proposal.preview.diffs.map((diff) => (
                  <TableRow key={diff.field}>
                    <TableCell className={`${cellClass} font-medium`}>
                      {diff.field}
                    </TableCell>
                    <TableCell className={`${cellClass} text-muted-foreground`}>
                      {diff.from}
                    </TableCell>
                    <TableCell className={`${cellClass} font-medium`}>
                      {diff.to}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {proposal.preview.kind === "fields" && (
            <Table>
              <TableBody>
                {proposal.preview.fields.map((field) => (
                  <TableRow key={field.label}>
                    <TableCell className={`${cellClass} w-32 font-medium`}>
                      {field.label}
                    </TableCell>
                    <TableCell className={cellClass}>{field.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {outcome?.state === "confirmed" && outcome.results && (
          <div className="space-y-1">
            <p className="text-xs font-medium">Result</p>
            <ul className="max-h-40 space-y-1 overflow-auto">
              {outcome.results.map((result) => (
                <li
                  key={`${result.index}-${result.name}`}
                  className={`flex items-start gap-1.5 rounded-md border p-1.5 text-xs ${
                    result.ok
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-destructive/40 bg-destructive/10"
                  }`}
                >
                  {result.ok ? (
                    <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <X className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                  )}
                  <span>
                    <span className="font-medium">
                      #{result.index} {result.name}
                    </span>{" "}
                    — {result.message}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {outcome?.state === "cancelled" && (
          <p className="text-xs text-muted-foreground">
            Cancelled — nothing was written.
          </p>
        )}

        {pending && (
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={handleConfirm}
              disabled={busy}
            >
              {status === "confirming" ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : (
                <Check className="mr-1.5 size-4" />
              )}
              Confirm
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={handleCancel}
              disabled={busy}
            >
              {status === "cancelling" ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : (
                <Ban className="mr-1.5 size-4" />
              )}
              Cancel
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
