import * as React from "react";
import { ArrowDownRight, ArrowUpRight, RotateCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";


import { TONE_TEXT } from "@/components/dashboard/tone";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CardStatus } from "./card-status";

type KpiCardProps = {
  label: string;
  icon: LucideIcon;
  value: string;
  status: CardStatus;
  onRetry: () => void;
  /** Scope of the number when it is not "now", e.g. "All time". */
  caption?: string;
  /** The comparison. percent null means there is no baseline yet. */
  delta?: { percent: number | null; label: string };
  /** Second line: context or the next action. */
  hint?: React.ReactNode;
  className?: string;
};

/** A headline number that always carries its context. */
export function KpiCard({
  label,
  icon: Icon,
  value,
  status,
  onRetry,
  caption,
  delta,
  hint,
  className,
}: KpiCardProps) {
  const percent = delta?.percent ?? null;
  const tone =
    percent === null || percent === 0
      ? "neutral"
      : percent > 0
        ? "good"
        : "bad";

  return (
    <Card className={cn("@container/card h-full", className)}>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon className="size-3.5" aria-hidden />
          <span>{label}</span>
          {caption && <span className="ml-auto text-xs">{caption}</span>}
        </CardDescription>

        {status === "loading" ? (
          <Skeleton className="mt-1 h-8 w-32" />
        ) : (
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {status === "error" ? "—" : value}
          </CardTitle>
        )}
      </CardHeader>

      <CardContent className="mt-auto flex flex-col gap-0.5 text-sm">
        {status === "loading" ? (
          <>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-36" />
          </>
        ) : status === "error" ? (
          <div role="alert" className="flex items-center gap-2">
            <span className="text-muted-foreground">Couldn&apos;t load</span>
            <Button variant="ghost" size="sm" onClick={onRetry}>
              <RotateCw />
              Retry
            </Button>
          </div>
        ) : (
          <>
            {delta && percent !== null && (
              <p className="flex items-center gap-1">
                <span
                  className={cn(
                    "flex items-center gap-0.5 font-medium tabular-nums",
                    TONE_TEXT[tone],
                  )}
                >
                  {percent >= 0 ? (
                    <ArrowUpRight className="size-4" aria-hidden />
                  ) : (
                    <ArrowDownRight className="size-4" aria-hidden />
                  )}
                  {Math.abs(percent)}%
                </span>
                <span className="text-muted-foreground">{delta.label}</span>
              </p>
            )}
            {hint && <p className="text-muted-foreground">{hint}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}
