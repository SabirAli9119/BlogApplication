import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import PageLoader from "@/components/feedback/PageLoader";
import ErrorState from "@/components/feedback/ErrorState";

/**
 * Route guard for login and sign-up pages: authenticated users are
 * redirected onward, unauthenticated users see the page.
 */
export default function GuestOnly() {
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

  if (user) {
    // Where to send the user after login.
    // `from` is set by protected routes that redirect unauthenticated users
    // to /login with `state={{ from: location }}`.
    const from = location.state?.from;
    const target =
      from && typeof from.pathname === "string"
        ? `${from.pathname}${from.search ?? ""}`
        : "/dashboard";

    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}