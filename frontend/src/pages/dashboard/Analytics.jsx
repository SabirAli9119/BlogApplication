import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BarChart3, TrendingUp } from "lucide-react";

import { DEFAULT_RANGE, RANGES } from "@/config/dashboard";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAnalytics } from "@/queries/dashboard";
import {
  extractArticles,
  extractSeries,
  extractTotals,
  prioritize,
} from "@/lib/dashboard";
import { formatCount } from "@/lib/format";
import Alert from "@/components/ui/Alert";
import Skeleton from "@/components/ui/Skeleton";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import DevJson from "@/components/dashboard/DevJson";
import RangeTabs from "@/components/dashboard/RangeTabs";
import StatCard from "@/components/dashboard/StatCard";
import { cx } from "@/lib/utils";

/* ------------------------------ Stat tones -------------------------------- */

const STAT_TONES = ["emerald", "blue", "violet", "amber"];

/* -------------------------------- Analytics ------------------------------- */

export default function Analytics() {
  useDocumentTitle("Analytics");

  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("range");
  const range = RANGES.some((entry) => entry.value === requested)
    ? requested
    : DEFAULT_RANGE;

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

  const rangeLabel =
    RANGES.find((entry) => entry.value === range)?.label ?? range;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            <BarChart3
              className="size-6 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            Analytics
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            How your stories are performing over time.
          </p>
        </div>

        <RangeTabs value={range} onChange={changeRange} />
      </div>

      {/* Loading */}
      {analytics.isLoading && (
        <div className="mt-6 space-y-4" aria-hidden="true">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      )}

      {/* Error */}
      {analytics.isError && (
        <Alert tone="error" className="mt-6">
          <span className="flex flex-wrap items-center gap-2">
            {analytics.error.message}
            <button
              type="button"
              onClick={() => analytics.refetch()}
              className={cx(
                "rounded-md px-2 py-0.5 font-medium text-emerald-700",
                "underline decoration-emerald-700/30 underline-offset-2",
                "transition-colors hover:bg-emerald-50 hover:decoration-emerald-700",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                "dark:text-emerald-400 dark:decoration-emerald-400/30",
                "dark:hover:bg-emerald-500/10 dark:hover:decoration-emerald-400",
                "dark:focus-visible:ring-offset-stone-900",
                "motion-reduce:transition-none"
              )}
            >
              Try again
            </button>
          </span>
        </Alert>
      )}

      {/* Content */}
      {analytics.isSuccess && (
        <div className="mt-6 space-y-8">
          {/* Stat cards */}
          {totals.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {totals.slice(0, 8).map((entry, index) => (
                <StatCard
                  key={entry.key}
                  label={entry.label}
                  value={entry.value}
                  color={STAT_TONES[index % STAT_TONES.length]}
                />
              ))}
            </div>
          )}

          {/* Chart */}
          {series ? (
            <AnalyticsChart
              series={series}
              label={`Activity over the last ${rangeLabel}`}
            />
          ) : (
            <Alert tone="info">
              There is no chart data for this period yet. Views, likes and
              comments will appear here as readers interact with your stories.
            </Alert>
          )}

          {/* Top stories */}
          {articles.length > 0 && (
            <section aria-labelledby="top-heading">
              <h2
                id="top-heading"
                className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 sm:text-xl dark:text-stone-50"
              >
                <TrendingUp
                  className="size-5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Your top stories
              </h2>

              <div
                className={cx(
                  "mt-3 overflow-x-auto rounded-2xl border",
                  "border-stone-200 bg-white",
                  "dark:border-stone-800 dark:bg-stone-900"
                )}
              >
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr
                      className={cx(
                        "border-b",
                        "border-stone-200 bg-stone-50",
                        "dark:border-stone-800 dark:bg-stone-800/60"
                      )}
                    >
                      <th
                        scope="col"
                        className="px-4 py-2.5 font-semibold text-stone-600 dark:text-stone-300"
                      >
                        Story
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2.5 text-right font-semibold text-stone-600 dark:text-stone-300"
                      >
                        Views
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2.5 text-right font-semibold text-stone-600 dark:text-stone-300"
                      >
                        Likes
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2.5 text-right font-semibold text-stone-600 dark:text-stone-300"
                      >
                        Comments
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {articles.map((article) => (
                      <tr
                        key={article.id ?? article.slug}
                        className={cx(
                          "border-b last:border-b-0",
                          "border-stone-100 transition-colors hover:bg-emerald-50/40",
                          "dark:border-stone-800 dark:hover:bg-emerald-500/5"
                        )}
                      >
                        <th
                          scope="row"
                          className="max-w-[16rem] px-4 py-2.5 font-medium text-stone-800 dark:text-stone-200"
                        >
                          {article.id ? (
                            <Link
                              to={`/dashboard/analytics/${article.id}`}
                              className={cx(
                                "block truncate rounded-sm transition-colors hover:text-emerald-700",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                                "dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-900",
                                "motion-reduce:transition-none"
                              )}
                            >
                              {article.title}
                            </Link>
                          ) : (
                            <span className="block truncate">
                              {article.title}
                            </span>
                          )}
                        </th>
                        <td className="px-4 py-2.5 text-right tabular-nums text-stone-600 dark:text-stone-400">
                          {formatCount(article.views)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-stone-600 dark:text-stone-400">
                          {formatCount(article.likes)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-stone-600 dark:text-stone-400">
                          {formatCount(article.comments)}
                        </td>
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