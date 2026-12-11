import { useQuery } from "@tanstack/react-query";
import {
  Clock3Icon,
  LayoutGridIcon,
  TimerIcon,
  UsersRoundIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { QUERY_KEYS } from "@/lib/query-keys";
import { useAuth } from "@/auth/context/auth-context";
import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";

type T_ServiceMetrics = {
  window: { from: string; to: string };
  tables: {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
    utilization: number;
  };
  orders: {
    active: number;
    inWindow: number;
    served: number;
    cancelled: number;
    avgServiceTimeMinutes: number | null;
    avgTableMinutes: number | null;
    avgWaitToStartMinutes: number | null;
  };
  waiters: {
    id: string;
    username: string;
    orders: number;
    served: number;
    active: number;
    avgServiceTimeMinutes: number | null;
  }[];
};

const fetchServiceMetrics = async () => {
  const response = await axiosInstance.get(
    UrlConstants.DASHBOARD_SERVICE_METRICS_URL,
  );
  return response.data as { data: T_ServiceMetrics };
};

const Stat = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Clock3Icon;
}) => (
  <div className="rounded-lg border bg-muted/40 px-3 py-2.5">
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Icon className="size-3.5" />
      {label}
    </p>
    <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
  </div>
);

/**
 * Admin floor tracking: table occupancy, how long orders take, and the
 * per-waiter breakdown — all computed from the order lifecycle timestamps.
 */
export function ServiceMetricsCard({
  className,
}: {
  className?: string;
}) {
  const { isAdmin } = useAuth();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD_SERVICE_METRICS],
    queryFn: fetchServiceMetrics,
    enabled: isAdmin,
    refetchInterval: 60000,
  });

  if (!isAdmin) return null;

  const metrics = data?.data;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <TimerIcon className="size-4" />
          Floor & Service Tracking
        </CardTitle>
        <CardDescription>
          Live table occupancy, service times and waiter performance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : isError || !metrics ? (
          <div className="text-center">
            <p className="text-sm text-destructive">
              Failed to load service metrics
            </p>
            <button
              type="button"
              className="mt-2 text-xs text-muted-foreground underline"
              onClick={() => refetch()}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat
                label="Tables occupied"
                value={`${metrics.tables.occupied}/${metrics.tables.total}`}
                icon={LayoutGridIcon}
              />
              <Stat
                label="Utilization"
                value={`${metrics.tables.utilization}%`}
                icon={LayoutGridIcon}
              />
              <Stat
                label="Avg service time"
                value={
                  metrics.orders.avgServiceTimeMinutes !== null
                    ? `${metrics.orders.avgServiceTimeMinutes} min`
                    : "—"
                }
                icon={Clock3Icon}
              />
              <Stat
                label="Avg table time"
                value={
                  metrics.orders.avgTableMinutes !== null
                    ? `${metrics.orders.avgTableMinutes} min`
                    : "—"
                }
                icon={TimerIcon}
              />
            </div>

            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary" className="tabular-nums">
                {metrics.orders.active} active now
              </Badge>
              <Badge variant="secondary" className="tabular-nums">
                {metrics.orders.served} served in window
              </Badge>
              <Badge variant="secondary" className="tabular-nums">
                {metrics.orders.cancelled} cancelled
              </Badge>
              {metrics.orders.avgWaitToStartMinutes !== null && (
                <Badge variant="outline" className="tabular-nums">
                  Kitchen wait ~{metrics.orders.avgWaitToStartMinutes} min
                </Badge>
              )}
            </div>

            {metrics.waiters.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <UsersRoundIcon className="size-3.5" />
                  By waiter
                </p>
                <ul className="space-y-1.5">
                  {metrics.waiters.map((waiter) => (
                    <li
                      key={waiter.id}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                    >
                      <span className="truncate font-medium">
                        {waiter.username}
                      </span>
                      <span className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                        <span>{waiter.active} active</span>
                        <span>{waiter.orders} orders</span>
                        <span>
                          {waiter.avgServiceTimeMinutes !== null
                            ? `${waiter.avgServiceTimeMinutes} min avg`
                            : "— avg"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
