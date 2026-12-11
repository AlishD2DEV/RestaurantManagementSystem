import * as React from "react";

import { TONE_BADGE, type Tone } from "@/components/dashboard/tone";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ViewAllPopover } from "./view-all-popover";
import { DashboardCard } from "./dashboard-card";
import type { CardStatus } from "./card-status";

/** How many rows a card shows before "View all". */
export const TOP_N = 5;

export type ListRowData = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  tone?: Tone;
  rank?: number;
};

export function ListRows({ rows }: { rows: ListRowData[] }) {
  return (
    <ul className="divide-y">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center gap-3 py-2.5">
          {row.rank !== undefined && (
            <span className="w-6 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
              #{row.rank}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{row.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.subtitle}
            </p>
          </div>
          <Badge
            variant="secondary"
            className={cn("shrink-0", TONE_BADGE[row.tone ?? "neutral"])}
          >
            {row.badge}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3 py-1">
      {Array.from({ length: TOP_N }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

type ActionListCardProps = {
  title: string;
  question: string;
  status: CardStatus;
  onRetry: () => void;
  /** The first TOP_N rows. */
  rows: ListRowData[];
  /** Size of the full list, so "View all" knows when to show. */
  total: number;
  /** One short line for the footer. */
  summary: React.ReactNode;
  viewAllTitle: string;
  /** The full list, rendered inside the "View all" popover. */
  viewAll: React.ReactNode;
  badge?: string;
  emptyTitle: string;
  emptyDescription: string;
  className?: string;
};

/**
 * The shared shell for "what to do next" cards (stock, seasonal, best
 * sellers): same header, top 5 rows, and a footer with "View all".
 */
export function ActionListCard({
  rows,
  total,
  summary,
  viewAllTitle,
  viewAll,
  ...card
}: ActionListCardProps) {
  return (
    <DashboardCard
      {...card}
      skeleton={<ListSkeleton />}
      footer={
        <>
          <span className="min-w-0 truncate">{summary}</span>
          {total > rows.length && (
            <ViewAllPopover title={viewAllTitle} count={total}>
              {viewAll}
            </ViewAllPopover>
          )}
        </>
      }
    >
      <ListRows rows={rows} />
    </DashboardCard>
  );
}
