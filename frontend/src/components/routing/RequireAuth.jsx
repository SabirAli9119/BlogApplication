import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";

/**
 * Route guard: pages inside this need a logged-in user.
 * Unauthenticated users are sent to /login, remembering where they were
 * headed so they can be sent back after signing in.
 */
export default function RequireAuth() {
  const { user, isLoading, isError, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;

  if (isError) {
    return (
      <ErrorState
        title="We couldn't check your session"
        message="Something went wrong while verifying your account. Please try again."
        onRetry={refetch}
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}