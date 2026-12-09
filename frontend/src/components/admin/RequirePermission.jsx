import { Outlet, useLocation } from "react-router-dom";
import { useAdminAccess } from "@/queries/admin";
import PageLoader from "@/components/feedback/PageLoader";
import EmptyState from "@/components/ui/EmptyState";

// Screens inside this guard need one permission. (The server still checks every request.)
export default function RequirePermission({ permission }) {
  const { isLoading, can } = useAdminAccess();
  const location = useLocation();

  // While permissions are still loading, show the loader instead of
  // flashing the "no access" screen for a frame.
  if (isLoading) return <PageLoader />;

  // A route wrapped in this guard without a permission is a coding mistake —
  // fail closed rather than open.
  const allowed = permission ? can(permission) : false;

  if (!allowed) {
    return (
      <EmptyState
        title="You don't have access to this screen"
        message={
          permission
            ? `It needs the permission "${permission}". Ask a Super Admin if you think you should have it.`
            : "This screen is misconfigured. Ask a Super Admin to check its route guard."
        }
        action={
          <a
            href="/admin"
            className="inline-flex items-center rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Back to overview
          </a>
        }
      />
    );
  }

  return <Outlet key={location.pathname} />;
}