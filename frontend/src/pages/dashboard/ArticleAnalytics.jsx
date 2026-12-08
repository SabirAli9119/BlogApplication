import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { DEFAULT_RANGE, RANGES } from "@/config/dashboard";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useArticleAnalytics } from "@/queries/dashboard";
import { extractSeries, extractTotals, prioritize } from "@/lib/dashboard";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import DevJson from "@/components/dashboard/DevJson";
import RangeTabs from "@/components/dashboard/RangeTabs";
import StatCard from "@/components/dashboard/StatCard";

export default function ArticleAnalytics() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("range");
  const range = RANGES.some((entry) => entry.value === requested) ? requested : DEFAULT_RANGE;

  const analytics = useArticleAnalytics(id, range);
  const data = analytics.data;
  const title = data?.blog?.title ?? data?.article?.title ?? data?.title ?? "Story analytics";
  useDocumentTitle(title);

  const totals = useMemo(() => prioritize(extractTotals(data)), [data]);
  const series = useMemo(() => extractSeries(data), [data]);

  const changeRange = (value) => {
    const next = new URLSearchParams(searchParams);
    next.set("range", value);
    setSearchParams(next, { replace: true });
  };

  return (
    <div>
      <Link to="/dashboard/analytics" className="text-sm text-brand-700 hover:underline">← All analytics</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold tracking-tight">{title}</h1>
        <RangeTabs value={range} onChange={changeRange} />
      </div>

      {analytics.isLoading && <Skeleton className="mt-6 h-80 w-full rounded-2xl" />}

      {analytics.isError && (
        <Alert tone="error" className="mt-6">
          {analytics.error.status === 404 ? "We couldn't find that story, or it isn't yours." : analytics.error.message}
        </Alert>
      )}

      {analytics.isSuccess && (
        <div className="mt-6 space-y-8">
          {totals.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {totals.slice(0, 8).map((entry) => (
                <StatCard key={entry.key} label={entry.label} value={entry.value} />
              ))}
            </div>
          )}
          {series ? (
            <AnalyticsChart series={series} label="This story's activity over time" />
          ) : (
            <Alert tone="info">No activity for this story in this period yet.</Alert>
          )}
        </div>
      )}

      <DevJson data={data} />
    </div>
  );
}