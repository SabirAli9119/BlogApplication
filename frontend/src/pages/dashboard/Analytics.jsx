import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DEFAULT_RANGE, RANGES } from "@/config/dashboard";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAnalytics } from "@/queries/dashboard";
import { extractArticles, extractSeries, extractTotals, prioritize } from "@/lib/dashboard";
import { formatCount } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import DevJson from "@/components/dashboard/DevJson";
import RangeTabs from "@/components/dashboard/RangeTabs";
import StatCard from "@/components/dashboard/StatCard";

export default function Analytics() {
  useDocumentTitle("Analytics");
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("range");
  const range = RANGES.some((entry) => entry.value === requested) ? requested : DEFAULT_RANGE;

  const analytics = useAnalytics(range);
  const data = analytics.data;
  const totals = useMemo(() => prioritize(extractTotals(data)), [data]);
  const series = useMemo(() => extractSeries(data), [data]);
  const articles = useMemo(() => extractArticles(data), [data]);

  const changeRange = (value) => {
    const next = new URLSearchParams(searchParams);
    next.set("range", value);
    setSearchParams(next, { replace: true });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold tracking-tight">Analytics</h1>
        <RangeTabs value={range} onChange={changeRange} />
      </div>

      {analytics.isLoading && (
        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      )}

      {analytics.isError && (
        <Alert tone="error" className="mt-6">
          {analytics.error.message}{" "}
          <button type="button" onClick={() => analytics.refetch()} className="font-medium underline">Try again</button>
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
            <AnalyticsChart series={series} label={`Activity over the last ${RANGES.find((entry) => entry.value === range)?.label}`} />
          ) : (
            <Alert tone="info">
              There is no chart data for this period yet. Views, likes and comments will appear here as readers
              interact with your stories.
            </Alert>
          )}

          {articles.length > 0 && (
            <section aria-labelledby="top-heading">
              <h2 id="top-heading" className="font-serif text-2xl font-bold">Your top stories</h2>
              <div className="mt-3 overflow-x-auto rounded-2xl border bg-white">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-zinc-50">
                      <th scope="col" className="px-4 py-2.5 font-medium">Story</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Views</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Likes</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articles.map((article) => (
                      <tr key={article.id ?? article.slug} className="border-b last:border-b-0">
                        <th scope="row" className="px-4 py-2.5 font-medium">
                          {article.id ? (
                            <Link to={`/dashboard/analytics/${article.id}`} className="hover:underline">{article.title}</Link>
                          ) : (
                            article.title
                          )}
                        </th>
                        <td className="px-4 py-2.5">{formatCount(article.views)}</td>
                        <td className="px-4 py-2.5">{formatCount(article.likes)}</td>
                        <td className="px-4 py-2.5">{formatCount(article.comments)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      <DevJson data={data} />
    </div>
  );
}