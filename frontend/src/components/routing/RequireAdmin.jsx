import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";
import Forbidden from "@/pages/Forbidden";

// This is only a convenience: it hides screens from non-admins.
// The real protection is on the server, which checks permissions on every request.
export default function RequireAdmin() {
  const { user, isLoading, isError, isAdmin, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) return <Forbidden />;
  return <Outlet />;
}