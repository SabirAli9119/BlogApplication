import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";

// Pages inside this guard need a logged-in user
export default function RequireAuth() {
  const { user, isLoading, isError, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState onRetry={refetch} />;
  // remember where they were going, so login can send them back
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}