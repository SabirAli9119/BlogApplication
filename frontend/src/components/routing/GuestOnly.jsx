import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";

// Login and sign-up pages: people who are already logged in are sent onward
export default function GuestOnly() {
  const { user, isLoading, isError, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState onRetry={refetch} />;
  if (user) {
    const from = location.state?.from;
    return <Navigate to={from ? `${from.pathname}${from.search}` : "/dashboard"} replace />;
  }
  return <Outlet />;
}