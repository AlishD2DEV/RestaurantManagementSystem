import { Link, Outlet } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

import { useAuth } from "@/auth/context/auth-context";
import { Button } from "@/components/ui/button";
import ScreenLoader from "@/components/ui/screen-loader";

/**
 * Admin-only route guard. Waiters (and any other role) get a 403 screen
 * instead of the dashboard; the sidebar already hides the link.
 */
export const RequireAdmin = () => {
  const { isAdmin, loading } = useAuth();

  if (loading) return <ScreenLoader />;

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">403 — Access denied</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            The dashboard is only available to the owner or an admin. You can
            keep taking orders from the floor screens.
          </p>
        </div>
        <Button asChild>
          <Link to="/tables">Back to Tables</Link>
        </Button>
      </div>
    );
  }

  return <Outlet />;
};
