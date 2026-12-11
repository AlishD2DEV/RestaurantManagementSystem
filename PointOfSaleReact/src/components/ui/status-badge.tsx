import { cn } from "@/lib/utils";

const StatusBadge = ({ status }: { status: boolean }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
      status
        ? "bg-green-500/10 text-green-600 dark:text-green-400"
        : "bg-red-500/10 text-red-600 dark:text-red-400",
    )}
  >
    <span
      className={cn(
        "size-1.5 rounded-full",
        status ? "bg-green-500" : "bg-red-500",
      )}
    />
    {status ? "Active" : "Inactive"}
  </span>
);
export default StatusBadge;
