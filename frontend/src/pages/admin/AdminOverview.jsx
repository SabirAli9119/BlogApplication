import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DEFAULT_RANGE } from "@/config/dashboard";
import { adminNav } from "@/config/navigation";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAdminAccess, useAdminData } from "@/queries/admin";
import { extractSeries, extractTotals, prioritize } from "@/lib/dashboard";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import DevJson from "@/components/dashboard/DevJson";
import RangeTabs from "@/components/dashboard/RangeTabs";
import StatCard from "@/components/dashboard/StatCard";

export default function AdminOverview() {
  useDocumentTitle("Admin");
  const { can } = useAdminAccess();
  const allowed = can("analytics:view");
  const [range, setRange] = useState(DEFAULT_RANGE);

  const dashboard = useAdminData("dashboard", "/admin/dashboard", undefined, allowed);
  const analytics = useAdminData("analytics", "/admin/analytics", { range }, allowed);

  const totals = useMemo(() => prioritize(extractTotals(dashboard.data)), [dashboard.data]);
  const series = useMemo(() => extractSeries(analytics.data), [analytics.data]);
  const shortcuts = adminNav.filter((item) => item.permission && can(item.permission));

  return (
    <div>
      <h1 className="font-serif text-3xl font-bold tracking-tight">Admin overview</h1>

      {!allowed && (
        <Alert tone="info" className="mt-6">
          Platform numbers need the "analytics:view" permission, which your role doesn't have. The screens you can use are
          in the sidebar.
        </Alert>
      )}

      {allowed && (
        <>
          {dashboard.isLoading && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          )}
          {dashboard.isError && <Alert tone="error" className="mt-6">{dashboard.error.message}</Alert>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {totals.slice(0, 8).map((entry) => (
              <StatCard key={entry.key} label={entry.label} value={entry.value} />
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-bold">Activity</h2>
            <RangeTabs value={range} onChange={setRange} />
          </div>
          <div className="mt-3">
            {analytics.isLoading && <Skeleton className="h-80 w-full rounded-2xl" />}
            {analytics.isError && <Alert tone="error">{analytics.error.message}</Alert>}
            {analytics.isSuccess && series && <AnalyticsChart series={series} label="Platform activity over time" />}
            {analytics.isSuccess && !series && <Alert tone="info">No chart data for this period yet.</Alert>}
          </div>
        </>
      )}

      {shortcuts.length > 0 && (
        <section aria-labelledby="shortcuts-heading" className="mt-10">
          <h2 id="shortcuts-heading" className="font-serif text-2xl font-bold">Jump to</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shortcuts.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link to={to} className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-medium hover:bg-zinc-50">
                  <Icon aria-hidden="true" className="size-4 text-brand-600" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DevJson data={dashboard.data} label="Dashboard totals, raw answer (development only)" />
    </div>
  );
}