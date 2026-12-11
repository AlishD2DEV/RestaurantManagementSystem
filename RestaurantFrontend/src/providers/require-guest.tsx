import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/auth/context/auth-context";
import ScreenLoader from "@/components/ui/screen-loader";

const RequireGuest = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <ScreenLoader />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
};

export default RequireGuest;
