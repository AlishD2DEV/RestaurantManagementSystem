import * as React from "react";
import { CircleAlert, RotateCw } from "lucide-react";

import NoData from "@/components/common/no-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CardStatus } from "./card-status";

type DashboardCardProps = {
  title: string;
  /** One line stating the question this card answers. */
  question: string;
  status: CardStatus;
  onRetry: () => void;
  /** Small chip next to the title, e.g. "All time". */
  badge?: string;
  /** Extra header control. */
  action?: React.ReactNode;
  /** Shown only when ready. Keeps every card's bottom edge consistent. */
  footer?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Skeleton that matches the loaded body. */
  skeleton?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/**
 * The one card shell for every dashboard widget: same header, same body
 * height, same loading / empty / error handling.
 */
export function DashboardCard({
  title,
  question,
  status,
  onRetry,
  badge,
  action,
  footer,
  emptyTitle = "No sales in this period",
  emptyDescription = "Sales will show up here once bills are made.",
  skeleton,
  className,
  children,
}: DashboardCardProps) {
  return (
    <Card className={cn("@container/card h-full", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{question}</CardDescription>
        {(badge || action) && (
          <CardAction className="flex items-center gap-2">
            {badge && <Badge variant="outline">{badge}</Badge>}
            {action}
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="flex min-h-[260px] flex-1 flex-col">
        {status === "loading" ? (
          (skeleton ?? <Skeleton className="w-full flex-1" />)
        ) : status === "error" ? (
          <div
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
          >
            <CircleAlert className="size-8 text-destructive" aria-hidden />
            <div>
              <p className="text-sm font-medium">
                Couldn&apos;t load {title.toLowerCase()}
              </p>
              <p className="text-xs text-muted-foreground">
                Check your connection and try again.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCw />
              Try again
            </Button>
          </div>
        ) : status === "empty" ? (
          <NoData
            title={emptyTitle}
            description={emptyDescription}
            className="py-2"
          />
        ) : (
          children
        )}
      </CardContent>

      {status === "ready" && footer && (
        <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}
