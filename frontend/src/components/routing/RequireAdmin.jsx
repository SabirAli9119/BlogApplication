import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";
import Forbidden from "@/pages/Forbidden";

/**
 * Convenience guard that hides admin-only screens from non-admins.
 *
 * NOTE: This is only a UI convenience — the real protection is enforced
 * server-side, which checks permissions on every request.
 */
export default function RequireAdmin() {
  const { user, isLoading, isError, isAdmin, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;

  if (isError) {
    return (
      <ErrorState
        title="We couldn't check your permissions"
        message="Something went wrong while verifying your account. Please try again."
        onRetry={refetch}
      />
    );
  }

  // Not logged in → redirect to login, remembering where they were headed.
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Logged in but not an admin → 403 page (not a redirect).
  if (!isAdmin) return <Forbidden />;

  return <Outlet />;
}